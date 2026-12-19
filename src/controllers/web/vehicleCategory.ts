import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import { requireCategory } from "../../services/fleet.js"
import { currentRateInclude, withCurrentRate } from "../../services/rates.js"
import { logAudit } from "../../utils/audit.js"
import { success } from "../../utils/http.js"
import type { CreateRateChargeInput, CreateVehicleCategoryInput, UpdateVehicleCategoryInput } from "../../validation/vehicleCategory.js"

export const listVehicleCategories = async (_req: Request, res: Response) => {
  const categories = await prisma.vehicleCategory.findMany({
    orderBy: { name: "asc" },
    include: currentRateInclude(),
  })
  success(res, { items: categories.map((category) => withCurrentRate(category)) })
}

export const createVehicleCategory = async (req: Request, res: Response) => {
  const input = req.body as CreateVehicleCategoryInput
  const created = await prisma.vehicleCategory.create({
    data: {
      name: input.name,
      rates: {
        create: {
          baseFarePaise: input.baseFarePaise,
          ratePerMinutePaise: input.ratePerMinutePaise,
          idleRatePerMinutePaise: input.idleRatePerMinutePaise,
        },
      },
    },
  })
  const category = withCurrentRate(
    await prisma.vehicleCategory.findUniqueOrThrow({
      where: { id: created.id },
      include: currentRateInclude(),
    })
  )
  await logAudit({
    req,
    action: "CREATE",
    resource: "VehicleCategory",
    resourceId: category.id,
    summary: `${req.user?.name ?? "Ops"} created vehicle category ${category.name}`,
    newData: category,
  })
  success(res, { category }, 201)
}

export const updateVehicleCategory = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const input = req.body as UpdateVehicleCategoryInput
  const existing = await requireCategory(id)
  const updated = await prisma.vehicleCategory.update({
    where: { id },
    data: { name: input.name },
    include: currentRateInclude(),
  })
  const category = withCurrentRate(updated)
  await logAudit({
    req,
    action: "UPDATE",
    resource: "VehicleCategory",
    resourceId: category.id,
    summary: `${req.user?.name ?? "Ops"} updated vehicle category ${category.name}`,
    oldData: existing,
    newData: category,
  })
  success(res, { category })
}

export const listRateCharges = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  await requireCategory(id)
  const items = await prisma.rateCharge.findMany({
    where: { categoryId: id },
    orderBy: { effectiveFrom: "desc" },
  })
  success(res, { items })
}

export const createRateCharge = async (req: Request, res: Response) => {
  const categoryId = String(req.params.id)
  const input = req.body as CreateRateChargeInput
  const category = await requireCategory(categoryId)
  const { rateCharge, previousRate } = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "vehicle_categories" WHERE "id" = ${categoryId} FOR UPDATE`
    const now = new Date()
    const previousRate = await tx.rateCharge.findFirst({
      where: { categoryId, isActive: true },
      orderBy: { effectiveFrom: "desc" },
    })
    await tx.rateCharge.updateMany({
      where: { categoryId, isActive: true },
      data: { isActive: false, deactivatedAt: now },
    })
    const rateCharge = await tx.rateCharge.create({
      data: {
        categoryId,
        baseFarePaise: input.baseFarePaise,
        ratePerMinutePaise: input.ratePerMinutePaise,
        idleRatePerMinutePaise: input.idleRatePerMinutePaise,
        effectiveFrom: now,
        isActive: true,
      },
    })
    return { rateCharge, previousRate }
  })
  await logAudit({
    req,
    action: "CREATE",
    resource: "RateCharge",
    resourceId: rateCharge.id,
    summary: `${req.user?.name ?? "Ops"} set rate for ${category.name}`,
    oldData: previousRate ?? undefined,
    newData: rateCharge,
  })
  success(res, { rateCharge }, 201)
}
