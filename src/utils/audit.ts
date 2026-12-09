import type { Request } from "express"
import { prisma } from "../database/prisma.js"

type AuditInput = {
  req?: Request
  actorId?: string | null
  action: string
  resource: string
  resourceId?: string | null
  summary?: string
  oldData?: unknown
  newData?: unknown
}

export const logAudit = async (input: AuditInput) => {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? input.req?.user?.id ?? null,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId ?? null,
        summary: input.summary,
        oldData: input.oldData as any,
        newData: input.newData as any,
        ip: input.req?.ip,
        userAgent: input.req?.headers["user-agent"],
      },
    })
  } catch (err) {
    console.error("Audit log failed", err)
  }
}
