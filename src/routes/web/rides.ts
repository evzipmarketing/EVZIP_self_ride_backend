// shortcut: stub rides routes; add ride actions when real ride flow and IoT land
import { Router } from "express"
import { getRide, listRides } from "../../controllers/web/ride.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { listRidesQuerySchema } from "../../validation/ride.js"

const r = Router()

r.get("/", verifyToken, authorize("ride", "read"), validate(listRidesQuerySchema, "query"), listRides)
r.get("/:id", verifyToken, authorize("ride", "read"), getRide)

export default r
