import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { redisDel } from "../../config/redis.js"
import { success } from "../../utils/http.js"
import { AppError } from "../../utils/errors.js"
import { logAudit } from "../../utils/audit.js"
import type { ListRidersQuery, UpdateRiderStatusInput } from "../../validation/rider.js"

const riderSelect = {
  id: true,
  phone: true,
  name: true,
  email: true,
  status: true,
  promoNotificationsEnabled: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  wallet: { select: { topupBalancePaise: true, referralBalancePaise: true } },
} satisfies Prisma.RiderSelect

const withWalletBalance = <T extends { wallet: { topupBalancePaise: number; referralBalancePaise: number } | null }>(rider: T) => ({
  ...rider,
  wallet: rider.wallet && {
    balancePaise: rider.wallet.topupBalancePaise + rider.wallet.referralBalancePaise,
    topupBalancePaise: rider.wallet.topupBalancePaise,
    referralBalancePaise: rider.wallet.referralBalancePaise,
  },
})

const requireRider = async (id: string) => {
  const rider = await prisma.rider.findUnique({ where: { id } })
  if (!rider) {
    throw new AppError("Rider not found", 404)
  }
  return rider
}

export const listRiders = async (req: Request, res: Response) => {
  const { page, limit, search, status } = req.query as unknown as ListRidersQuery
  const where: Prisma.RiderWhereInput = {}
  if (status) where.status = status
  if (search) {
    where.OR = [
      { phone: { contains: search, mode: "insensitive" } },
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ]
  }
  const [rows, total] = await Promise.all([
    prisma.rider.findMany({
      where,
      select: riderSelect,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.rider.count({ where }),
  ])
  success(res, { items: rows.map(withWalletBalance), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}

export const getRider = async (req: Request, res: Response) => {
  const rider = await prisma.rider.findUnique({
    where: { id: String(req.params.id) },
    select: {
      ...riderSelect,
      paymentOrders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          razorpayOrderId: true,
          razorpayPaymentId: true,
          amountPaise: true,
          status: true,
          method: true,
          paidAt: true,
          createdAt: true,
        },
      },
    },
  })
  if (!rider) {
    throw new AppError("Rider not found", 404)
  }
  success(res, { rider: withWalletBalance(rider) })
}

export const updateRiderStatus = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const { status } = req.body as UpdateRiderStatusInput
  const existing = await requireRider(id)
  const rider = await prisma.rider.update({ where: { id }, data: { status }, select: riderSelect })
  if (status !== "ACTIVE") {
    const revoked = await redisDel(`session:app:${id}`)
    if (!revoked) {
      throw new AppError("Session service unavailable", 503)
    }
  }
  await logAudit({
    req,
    action: "UPDATE",
    resource: "Rider",
    resourceId: rider.id,
    summary: `${req.user?.name ?? "Ops"} set rider ${rider.phone} status to ${status}`,
    oldData: { status: existing.status },
    newData: { status: rider.status },
  })
  success(res, { rider: withWalletBalance(rider) })
}
