import { Router } from "express"
import {
  createRole,
  deleteRole,
  getRolesAndPermissions,
  renameRole,
  setRolePermissions,
} from "../../controllers/web/roles.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { createRoleSchema, renameRoleSchema, setRolePermissionsSchema } from "../../validation/roles.js"

const r = Router()

r.get("/rolesAndPermissions", verifyToken, authorize("role", "read"), getRolesAndPermissions)
r.post("/roles", verifyToken, authorize("role", "create"), validate(createRoleSchema), createRole)
r.patch("/roles/:id", verifyToken, authorize("role", "edit"), validate(renameRoleSchema), renameRole)
r.put("/roles/:id/permissions", verifyToken, authorize("role", "assign_perm"), validate(setRolePermissionsSchema), setRolePermissions)
r.delete("/roles/:id", verifyToken, authorize("role", "delete"), deleteRole)

export default r
