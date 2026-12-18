import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { success } from "../../utils/http.js"
import type { ListLedgerQuery } from "../../validation/ledger.js"

export const listLedger = async (req: Request, res: Response) => {
  const { page, limit, search, type, refType, riderId, from, to } = req.query as unknown as ListLedgerQuery
  const where: Prisma.WalletLedgerWhereInput = {}
  if (type) where.type = type
  if (refType) where.refType = refType
  if (riderId) where.wallet = { riderId }
  if (from || to) where.createdAt = { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) }
  if (search) {
    where.OR = [
      { refId: { contains: search, mode: "insensitive" } },
      { note: { contains: search, mode: "insensitive" } },
      { wallet: { rider: { phone: { contains: search, mode: "insensitive" } } } },
      { wallet: { rider: { name: { contains: search, mode: "insensitive" } } } },
    ]
  }
  const [items, total] = await Promise.all([
    prisma.walletLedger.findMany({
      where,
      include: {
        wallet: {
          select: {
            riderId: true,
            rider: { select: { id: true, phone: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.walletLedger.count({ where }),
  ])
  success(res, { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}
