import { z } from "zod"

const roleName = z.string().trim().min(2).max(50).transform((name) => name.toUpperCase())

export const createRoleSchema = z.object({ name: roleName })
export const renameRoleSchema = z.object({ name: roleName })
export const setRolePermissionsSchema = z.object({ permissionIds: z.array(z.string().uuid()).max(500) })
