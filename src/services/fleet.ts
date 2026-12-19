import { prisma } from "../database/prisma.js"
import { AppError } from "../utils/errors.js"

export const activeHubWhere = { deletedAt: null } as const
export const activeVehicleWhere = { deletedAt: null } as const
export const usableVehicleWhere = { deletedAt: null, isActive: true } as const
export const vehicleInclude = {
  hub: { select: { id: true, name: true, hubCode: true, city: true } },
  category: { select: { id: true, name: true } },
} as const

export const softDeleteData = () => ({ deletedAt: new Date(), isActive: false })

export const requireActiveHub = async (id: string) => {
  const hub = await prisma.hub.findFirst({ where: { id, ...activeHubWhere } })
  if (!hub) {
    throw new AppError("Hub not found", 404)
  }
  return hub
}

export const requireCategory = async (id: string) => {
  const category = await prisma.vehicleCategory.findUnique({ where: { id } })
  if (!category) {
    throw new AppError("Vehicle category not found", 404)
  }
  return category
}

export const requireActiveVehicle = async (id: string) => {
  const vehicle = await prisma.vehicle.findFirst({ where: { id, ...activeVehicleWhere }, include: vehicleInclude })
  if (!vehicle) {
    throw new AppError("Vehicle not found", 404)
  }
  return vehicle
}
