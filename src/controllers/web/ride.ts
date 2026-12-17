// shortcut: ride API is a stub over the minimal Ride model; replace controller + model when real ride flow and IoT land
import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { success } from "../../utils/http.js"
import { AppError } from "../../utils/errors.js"
import type { ListRidesQuery } from "../../validation/ride.js"

const rideInclude = {
  rider: { select: { id: true, phone: true, name: true } },
  vehicle: { select: { id: true, registrationNumber: true } },
} satisfies Prisma.RideInclude

export const listRides = async (req: Request, res: Response) => {
  const { page, limit, status, riderId, vehicleId, from, to } = req.query as unknown as ListRidesQuery
  const where: Prisma.RideWhereInput = {}
  if (status) where.status = status
  if (riderId) where.riderId = riderId
  if (vehicleId) where.vehicleId = vehicleId
  if (from || to) where.startedAt = { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) }
  const [items, total] = await Promise.all([
    prisma.ride.findMany({
      where,
      include: rideInclude,
      orderBy: { startedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.ride.count({ where }),
  ])
  success(res, { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}

export const getRide = async (req: Request, res: Response) => {
  const ride = await prisma.ride.findUnique({
    where: { id: String(req.params.id) },
    include: rideInclude,
  })
  if (!ride) {
    throw new AppError("Ride not found", 404)
  }
  success(res, { ride })
}
