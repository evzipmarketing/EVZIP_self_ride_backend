import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { activeHubWhere, activeVehicleWhere, requireActiveHub, softDeleteData } from "../../services/fleet.js"
import { AppError } from "../../utils/errors.js"
import { success } from "../../utils/http.js"
import { logAudit } from "../../utils/audit.js"
import { stateCodeFor } from "../../utils/indianStates.js"
import type { CreateHubInput, ListHubsQuery, UpdateHubInput } from "../../validation/hub.js"

const hubCodePrefix = (state: string, city: string) => {
  const stateCode = stateCodeFor(state)
  if (!stateCode) {
    throw new AppError(`Unknown state "${state}". Use full Indian state or union territory name.`, 400)
  }
  const cityCode = city.replace(/[^a-zA-Z]/g, "").slice(0, 3).toUpperCase()
  if (!cityCode) {
    throw new AppError("city must contain letters", 400)
  }
  return `${stateCode}-${cityCode}-`
}

// shortcut: table-level lock serializes hub creates across prefixes; switch to a per-prefix counter if hub creation volume grows
const nextHubCode = async (tx: Prisma.TransactionClient, prefix: string) => {
  await tx.$executeRawUnsafe('LOCK TABLE "hubs" IN SHARE ROW EXCLUSIVE MODE')
  const rows = await tx.$queryRaw<{ lastNumber: number | null }[]>`
    SELECT MAX(SUBSTRING("hubCode" FROM LENGTH(${prefix}) + 1)::int) AS "lastNumber"
    FROM "hubs"
    WHERE "hubCode" LIKE ${`${prefix}%`}
      AND SUBSTRING("hubCode" FROM LENGTH(${prefix}) + 1) ~ '^[0-9]+$'
  `
  const lastNumber = rows[0]?.lastNumber ?? 0
  return `${prefix}${String(lastNumber + 1).padStart(3, "0")}`
}

export const createHub = async (req: Request, res: Response) => {
  const input = req.body as CreateHubInput
  const prefix = hubCodePrefix(input.state, input.city)
  const hub = await prisma.$transaction(async (tx) => {
    const hubCode = await nextHubCode(tx, prefix)
    return tx.hub.create({
      data: {
        name: input.name,
        hubCode,
        city: input.city,
        state: input.state,
        address: input.address,
        pinCode: input.pinCode,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        isActive: input.isActive ?? true,
      },
    })
  })
  await logAudit({
    req,
    action: "CREATE",
    resource: "Hub",
    resourceId: hub.id,
    summary: `${req.user?.name ?? "Ops"} created hub ${hub.name}`,
    newData: hub,
  })
  success(res, { hub }, 201)
}

export const listHubs = async (req: Request, res: Response) => {
  const { page, limit, search, city, isActive } = req.query as unknown as ListHubsQuery
  const where: Prisma.HubWhereInput = { ...activeHubWhere }
  if (typeof isActive === "boolean") where.isActive = isActive
  if (city) where.city = { equals: city, mode: "insensitive" }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { hubCode: { contains: search, mode: "insensitive" } },
      { city: { contains: search, mode: "insensitive" } },
    ]
  }
  const [items, total] = await Promise.all([
    prisma.hub.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.hub.count({ where }),
  ])
  success(res, { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}

export const getHub = async (req: Request, res: Response) => {
  const hub = await requireActiveHub(String(req.params.id))
  success(res, { hub })
}

export const updateHub = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const input = req.body as UpdateHubInput
  const existing = await requireActiveHub(id)
  const hub = await prisma.hub.update({ where: { id }, data: input })
  await logAudit({
    req,
    action: "UPDATE",
    resource: "Hub",
    resourceId: hub.id,
    summary: `${req.user?.name ?? "Ops"} updated hub ${hub.name}`,
    oldData: existing,
    newData: hub,
  })
  success(res, { hub })
}

export const deleteHub = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const existing = await requireActiveHub(id)
  const attachedVehicles = await prisma.vehicle.count({ where: { hubId: id, ...activeVehicleWhere } })
  if (attachedVehicles > 0) {
    throw new AppError("Hub cannot be deleted while vehicles are attached", 409)
  }
  const data = softDeleteData()
  await prisma.hub.update({ where: { id }, data })
  await logAudit({
    req,
    action: "DELETE",
    resource: "Hub",
    resourceId: existing.id,
    summary: `${req.user?.name ?? "Ops"} deleted hub ${existing.name}`,
    oldData: existing,
    newData: data,
  })
  success(res, { message: "Hub deleted" })
}
