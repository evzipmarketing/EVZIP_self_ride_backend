import { z } from "zod"

const maxPaise = 2_000_000_000

export const createVehicleCategorySchema = z.object({
  name: z.string().trim().min(1, "name is required").max(100),
  baseFarePaise: z.number().int().min(0).max(maxPaise),
  ratePerMinutePaise: z.number().int().min(1).max(maxPaise),
  idleRatePerMinutePaise: z.number().int().min(0).max(maxPaise),
}).strict()

export const updateVehicleCategorySchema = z.object({
  name: z.string().trim().min(1, "name is required").max(100),
}).strict()

export const createRateChargeSchema = z.object({
  baseFarePaise: z.number().int().min(0).max(maxPaise),
  ratePerMinutePaise: z.number().int().min(1).max(maxPaise),
  idleRatePerMinutePaise: z.number().int().min(0).max(maxPaise),
}).strict()

export type CreateVehicleCategoryInput = z.infer<typeof createVehicleCategorySchema>
export type UpdateVehicleCategoryInput = z.infer<typeof updateVehicleCategorySchema>
export type CreateRateChargeInput = z.infer<typeof createRateChargeSchema>
