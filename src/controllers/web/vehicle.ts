import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { activeVehicleWhere, requireCategory, requireActiveHub, requireActiveVehicle, softDeleteData, vehicleInclude } from "../../services/fleet.js"
import { success } from "../../utils/http.js"
import { logAudit } from "../../utils/audit.js"
import type { CreateVehicleInput, ListVehiclesQuery, UpdateVehicleInput } from "../../validation/vehicle.js"

export const createVehicle = async (req: Request, res: Response) => {
  const input = req.body as CreateVehicleInput
  await requireCategory(input.categoryId)
  await requireActiveHub(input.hubId)
  const vehicle = await prisma.vehicle.create({
    data: {
      registrationNumber: input.registrationNumber,
      batteryId: input.batteryId,
      categoryId: input.categoryId,
      hubId: input.hubId,
      make: input.make,
      model: input.model,
      color: input.color,
      year: input.year,
      isActive: input.isActive ?? true,
    },
    include: vehicleInclude,
  })
  await logAudit({
    req,
    action: "CREATE",
    resource: "Vehicle",
    resourceId: vehicle.id,
    summary: `${req.user?.name ?? "Ops"} created vehicle ${vehicle.registrationNumber}`,
    newData: vehicle,
  })
  success(res, { vehicle }, 201)
}

export const listVehicles = async (req: Request, res: Response) => {
  const { page, limit, search, hubId, isActive } = req.query as unknown as ListVehiclesQuery
  const where: Prisma.VehicleWhereInput = { ...activeVehicleWhere }
  if (typeof isActive === "boolean") where.isActive = isActive
  if (hubId) where.hubId = hubId
  if (search) {
    where.OR = [
      { registrationNumber: { contains: search, mode: "insensitive" } },
      { make: { contains: search, mode: "insensitive" } },
      { model: { contains: search, mode: "insensitive" } },
    ]
  }
  const [items, total] = await Promise.all([
    prisma.vehicle.findMany({
      where,
      include: vehicleInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.vehicle.count({ where }),
  ])
  success(res, { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}

export const getVehicle = async (req: Request, res: Response) => {
  const vehicle = await requireActiveVehicle(String(req.params.id))
  success(res, { vehicle })
}

export const updateVehicle = async (req: Request, res: Response) => {
  const input = req.body as UpdateVehicleInput
  const existing = await requireActiveVehicle(String(req.params.id))
  if (input.categoryId !== undefined) {
    await requireCategory(input.categoryId)
  }
  if (input.hubId !== undefined) {
    await requireActiveHub(input.hubId)
  }
  const vehicle = await prisma.vehicle.update({
    where: { id: existing.id },
    data: {
      registrationNumber: input.registrationNumber,
      batteryId: input.batteryId,
      categoryId: input.categoryId,
      hubId: input.hubId,
      make: input.make,
      model: input.model,
      color: input.color,
      year: input.year,
      isActive: input.isActive,
    },
    include: vehicleInclude,
  })
  await logAudit({
    req,
    action: "UPDATE",
    resource: "Vehicle",
    resourceId: vehicle.id,
    summary: `${req.user?.name ?? "Ops"} updated vehicle ${vehicle.registrationNumber}`,
    oldData: existing,
    newData: vehicle,
  })
  success(res, { vehicle })
}

export const deleteVehicle = async (req: Request, res: Response) => {
  const existing = await requireActiveVehicle(String(req.params.id))
  const data = softDeleteData()
  await prisma.vehicle.update({ where: { id: existing.id }, data })
  await logAudit({
    req,
    action: "DELETE",
    resource: "Vehicle",
    resourceId: existing.id,
    summary: `${req.user?.name ?? "Ops"} deleted vehicle ${existing.registrationNumber}`,
    oldData: existing,
    newData: data,
  })
  success(res, { message: "Vehicle deleted" })
}
