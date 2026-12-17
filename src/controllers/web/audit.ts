import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"
import { success } from "../../utils/http.js"
import type { ListAuditLogsQuery } from "../../validation/audit.js"

const actorSelect = { select: { id: true, name: true, phone: true } }

export const listAuditLogs = async (req: Request, res: Response) => {
  const { page, limit, search, actorId, resource, action, from, to } = req.query as unknown as ListAuditLogsQuery
  const where: Prisma.AuditLogWhereInput = {}
  if (actorId) where.actorId = actorId
  if (resource) where.resource = { equals: resource, mode: "insensitive" }
  if (action) where.action = { equals: action, mode: "insensitive" }
  if (from || to) where.createdAt = { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) }
  if (search) {
    where.OR = [
      { summary: { contains: search, mode: "insensitive" } },
      { resourceId: { contains: search, mode: "insensitive" } },
    ]
  }
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      select: {
        id: true,
        actorId: true,
        action: true,
        resource: true,
        resourceId: true,
        summary: true,
        oldData: true,
        newData: true,
        ip: true,
        createdAt: true,
        actor: actorSelect,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ])
  success(res, { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}
