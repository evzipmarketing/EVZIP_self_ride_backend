import { z } from "zod"

export const listRidesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["ACTIVE", "ENDED", "CANCELLED"]).optional(),
  riderId: z.string().uuid("riderId must be a valid UUID").optional(),
  vehicleId: z.string().uuid("vehicleId must be a valid UUID").optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

export type ListRidesQuery = z.infer<typeof listRidesQuerySchema>
