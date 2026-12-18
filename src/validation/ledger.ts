import { z } from "zod"

export const listLedgerQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  type: z.enum(["CREDIT", "DEBIT"]).optional(),
  refType: z.enum(["TOPUP", "RIDE", "REFUND", "REFERRAL"]).optional(),
  riderId: z.string().uuid("riderId must be a valid UUID").optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

export type ListLedgerQuery = z.infer<typeof listLedgerQuerySchema>
