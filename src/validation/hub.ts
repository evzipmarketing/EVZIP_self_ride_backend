import { z } from "zod"

const requiredText = (field: string, max = 150) =>
  z.string().trim().min(1, `${field} is required`).max(max)

export const createHubSchema = z.object({
  name: requiredText("name"),
  city: requiredText("city", 100),
  state: requiredText("state", 100),
  address: requiredText("address", 255),
  pinCode: z.string().trim().regex(/^\d{6}$/, "pinCode must be 6 digits"),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  isActive: z.boolean().optional(),
}).strict()

export const updateHubSchema = createHubSchema.partial().strict()

export const listHubsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
})

export type CreateHubInput = z.infer<typeof createHubSchema>
export type UpdateHubInput = z.infer<typeof updateHubSchema>
export type ListHubsQuery = z.infer<typeof listHubsQuerySchema>
