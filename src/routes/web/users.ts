import { Router } from "express"
import { createUser, getUser, listUsers, updateUser, updateUserStatus } from "../../controllers/web/user.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { createUserSchema, listUsersQuerySchema, updateUserSchema, updateUserStatusSchema } from "../../validation/user.js"

const r = Router()

r.post("/", verifyToken, authorize("user", "create"), validate(createUserSchema), createUser)
r.get("/", verifyToken, authorize("user", "read"), validate(listUsersQuerySchema, "query"), listUsers)
r.get("/:id", verifyToken, authorize("user", "read"), getUser)
r.patch("/:id/status", verifyToken, authorize("user", "status:update"), validate(updateUserStatusSchema), updateUserStatus)
r.patch("/:id", verifyToken, authorize("user", "edit"), validate(updateUserSchema), updateUser)

export default r
