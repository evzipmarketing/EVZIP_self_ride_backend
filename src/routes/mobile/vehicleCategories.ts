import { Router } from "express"
import { listVehicleCategories } from "../../controllers/mobile/vehicleCategory.js"
import { verifyRiderToken } from "../../middleware/verifyToken.js"

const r = Router()

r.get("/", verifyRiderToken, listVehicleCategories)

export default r
