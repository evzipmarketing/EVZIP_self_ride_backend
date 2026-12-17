import { z } from "zod"

const phone = z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit phone number")
const email = z.string().trim().email("Enter a valid email").max(120)

export const createUserSchema = z.object({
  phone,
  name: z.string().trim().min(1, "name is required").max(100),
  email: email.nullable().optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  roleId: z.string().uuid("roleId must be a valid UUID"),
}).strict()

export const updateUserSchema = z.object({
  phone: phone.optional(),
  name: z.string().trim().min(1, "name is required").max(100).optional(),
  email: email.nullable().optional(),
  roleId: z.string().uuid("roleId must be a valid UUID").optional(),
}).strict()

export const updateUserStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED", "TERMINATED", "BLACKLISTED"]),
}).strict()

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  roleId: z.string().uuid("roleId must be a valid UUID").optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "DELETED", "TERMINATED", "BLACKLISTED"]).optional(),
})

export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>
