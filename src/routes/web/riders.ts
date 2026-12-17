import { Router } from "express"
import { getRider, listRiders, updateRiderStatus } from "../../controllers/web/rider.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { listRidersQuerySchema, updateRiderStatusSchema } from "../../validation/rider.js"

const r = Router()

r.get("/", verifyToken, authorize("rider", "read"), validate(listRidersQuerySchema, "query"), listRiders)
r.get("/:id", verifyToken, authorize("rider", "read"), getRider)
r.patch("/:id/status", verifyToken, authorize("rider", "status:update"), validate(updateRiderStatusSchema), updateRiderStatus)

export default r
