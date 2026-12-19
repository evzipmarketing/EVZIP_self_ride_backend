import { z } from "zod"

const optionalText = (max: number) =>
  z.string().trim().min(1).max(max).nullable().optional()

const currentYear = new Date().getFullYear()

export const createVehicleSchema = z.object({
  registrationNumber: z.string().trim().min(1, "registrationNumber is required").max(15).transform((value) => value.toUpperCase()),
  batteryId: optionalText(100),
  categoryId: z.string().uuid("categoryId must be a valid UUID"),
  hubId: z.string().uuid("hubId must be a valid UUID"),
  make: optionalText(100),
  model: optionalText(100),
  color: optionalText(50),
  year: z.number().int().min(1900).max(currentYear + 1).nullable().optional(),
  isActive: z.boolean().optional(),
}).strict()

export const updateVehicleSchema = createVehicleSchema.partial().strict()

export const listVehiclesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  hubId: z.string().uuid("hubId must be a valid UUID").optional(),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
})

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>
export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>
export type ListVehiclesQuery = z.infer<typeof listVehiclesQuerySchema>
