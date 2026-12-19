import { PERMISSION_REGISTRY } from "./perm.js"

export type RoleName = "ADMIN" | "OPS"

export const allPermissions = PERMISSION_REGISTRY.flatMap((group) => group.actions.map((action) => `${group.resource}:${action}`))

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleName, string[]> = {
  ADMIN: allPermissions,
  OPS: [
    "user:read",
    "role:read",
    "auditLog:read",
    "hub:read",
    "hub:create",
    "hub:edit",
    "hub:delete",
    "vehicle:read",
    "vehicle:create",
    "vehicle:edit",
    "vehicle:delete",
    "vehicleCategory:read",
    "vehicleCategory:create",
    "vehicleCategory:edit",
    "rider:read",
    "rider:status:update",
    "payment:read",
    "ride:read",
    "ledger:read",
  ],
}

export const SEEDED_ROLES = Object.keys(DEFAULT_ROLE_PERMISSIONS) as RoleName[]
