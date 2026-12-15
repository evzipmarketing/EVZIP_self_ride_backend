export const PERMISSION_REGISTRY = [
  { 
    resource: "user", 
    actions: ["read", "role:assign", "status:update"] 
  },
  { 
    resource: "role", 
    actions: ["read", "create", "edit", "assign_perm", "delete"] 
  },
  { 
    resource: "auditLog", 
    actions: ["read"]
  },
] as const

export type AppResource = (typeof PERMISSION_REGISTRY)[number]["resource"]
export type AppAction = (typeof PERMISSION_REGISTRY)[number]["actions"][number]