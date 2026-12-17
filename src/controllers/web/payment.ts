import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { success } from "../../utils/http.js"
import type { ListPaymentsQuery } from "../../validation/payment.js"

const paymentInclude = {
  rider: { select: { id: true, phone: true, name: true } },
} satisfies Prisma.PaymentOrderInclude

export const listPayments = async (req: Request, res: Response) => {
  const { page, limit, search, status, riderId, from, to } = req.query as unknown as ListPaymentsQuery
  const where: Prisma.PaymentOrderWhereInput = {}
  if (status) where.status = status
  if (riderId) where.riderId = riderId
  if (from || to) where.createdAt = { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) }
  if (search) {
    where.OR = [
      { razorpayOrderId: { contains: search, mode: "insensitive" } },
      { razorpayPaymentId: { contains: search, mode: "insensitive" } },
      { rider: { phone: { contains: search, mode: "insensitive" } } },
      { rider: { name: { contains: search, mode: "insensitive" } } },
    ]
  }
  const [items, total] = await Promise.all([
    prisma.paymentOrder.findMany({
      where,
      include: paymentInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.paymentOrder.count({ where }),
  ])
  success(res, { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}
