import { Router } from "express"
import { createVehicle, deleteVehicle, getVehicle, listVehicles, updateVehicle } from "../../controllers/web/vehicle.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { createVehicleSchema, listVehiclesQuerySchema, updateVehicleSchema } from "../../validation/vehicle.js"

const r = Router()

r.post("/", verifyToken, authorize("vehicle", "create"), validate(createVehicleSchema), createVehicle)
r.get("/", verifyToken, authorize("vehicle", "read"), validate(listVehiclesQuerySchema, "query"), listVehicles)
r.get("/:id", verifyToken, authorize("vehicle", "read"), getVehicle)
r.patch("/:id", verifyToken, authorize("vehicle", "edit"), validate(updateVehicleSchema), updateVehicle)
r.delete("/:id", verifyToken, authorize("vehicle", "delete"), deleteVehicle)

export default r
