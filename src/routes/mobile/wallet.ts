import { Router } from "express"
import { verifyRiderToken } from "../../middleware/verifyToken.js"
import { validate } from "../../middleware/validate.js"
import { topupOrderSchema } from "../../validation/wallet.js"
import { createTopupOrder } from "../../controllers/mobile/wallet.js"

const r = Router()

r.post("/topup/order", verifyRiderToken, validate(topupOrderSchema), createTopupOrder)

export default r
