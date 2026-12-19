import { Router } from "express"
import {
  createRateCharge,
  createVehicleCategory,
  listRateCharges,
  listVehicleCategories,
  updateVehicleCategory,
} from "../../controllers/web/vehicleCategory.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import {
  createRateChargeSchema,
  createVehicleCategorySchema,
  updateVehicleCategorySchema,
} from "../../validation/vehicleCategory.js"

const r = Router()

r.get("/", verifyToken, authorize("vehicleCategory", "read"), listVehicleCategories)
r.post("/", verifyToken, authorize("vehicleCategory", "create"), validate(createVehicleCategorySchema), createVehicleCategory)
r.patch("/:id", verifyToken, authorize("vehicleCategory", "edit"), validate(updateVehicleCategorySchema), updateVehicleCategory)
r.get("/:id/rates", verifyToken, authorize("vehicleCategory", "read"), listRateCharges)
r.post("/:id/rates", verifyToken, authorize("vehicleCategory", "edit"), validate(createRateChargeSchema), createRateCharge)

export default r
