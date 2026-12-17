import { z } from "zod"

export const listPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["CREATED", "PAID", "FAILED"]).optional(),
  riderId: z.string().uuid("riderId must be a valid UUID").optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>
