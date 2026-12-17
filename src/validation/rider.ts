import { z } from "zod"

export const updateRiderStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
}).strict()

export const listRidersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "DELETED"]).optional(),
})

export type UpdateRiderStatusInput = z.infer<typeof updateRiderStatusSchema>
export type ListRidersQuery = z.infer<typeof listRidersQuerySchema>
