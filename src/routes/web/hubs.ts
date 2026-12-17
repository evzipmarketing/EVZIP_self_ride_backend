import { Router } from "express"
import { createHub, deleteHub, getHub, listHubs, updateHub } from "../../controllers/web/hub.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { createHubSchema, listHubsQuerySchema, updateHubSchema } from "../../validation/hub.js"

const r = Router()

r.post("/", verifyToken, authorize("hub", "create"), validate(createHubSchema), createHub)
r.get("/", verifyToken, authorize("hub", "read"), validate(listHubsQuerySchema, "query"), listHubs)
r.get("/:id", verifyToken, authorize("hub", "read"), getHub)
r.patch("/:id", verifyToken, authorize("hub", "edit"), validate(updateHubSchema), updateHub)
r.delete("/:id", verifyToken, authorize("hub", "delete"), deleteHub)

export default r
