export const PERMISSION_REGISTRY = [
  { 
    resource: "user", 
    actions: ["read", "create", "edit", "role:assign", "status:update"] 
  },
  { 
    resource: "role", 
    actions: ["read", "create", "edit", "assign_perm", "delete"] 
  },
  { 
    resource: "auditLog", 
    actions: ["read"]
  },
  { 
    resource: "hub", 
    actions: ["read", "create", "edit", "delete"] 
  },
  { 
    resource: "vehicle", 
    actions: ["read", "create", "edit", "delete"] 
  },
  {
    resource: "vehicleCategory",
    actions: ["read", "create", "edit"]
  },
  {
    resource: "rider",
    actions: ["read", "status:update"]
  },
  {
    resource: "payment",
    actions: ["read"]
  },
  {
    resource: "ride",
    actions: ["read"]
  },
  {
    resource: "ledger",
    actions: ["read"]
  },
  {
    resource: "campaign",
    actions: ["read", "create", "edit", "cancel"]
  },
] as const

export type AppResource = (typeof PERMISSION_REGISTRY)[number]["resource"]
export type AppAction = (typeof PERMISSION_REGISTRY)[number]["actions"][number]