import { z } from "zod"

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  actorId: z.string().uuid("actorId must be a valid UUID").optional(),
  resource: z.string().trim().max(100).optional(),
  action: z.string().trim().max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>
