import { Router } from "express"
import { verifyRiderToken } from "../../middleware/verifyToken.js"
import { validate } from "../../middleware/validate.js"
import { applyIdempotency } from "../../middleware/idempotency.js"
import { topupOrderSchema, topupVerifySchema, topupsQuerySchema } from "../../validation/wallet.js"
import { createTopupOrder, getWallet, listTopups, topupOrderVerify } from "../../controllers/mobile/wallet.js"

const r = Router()

r.get("/", verifyRiderToken, getWallet)
r.get("/topups", verifyRiderToken, validate(topupsQuerySchema, "query"), listTopups)
r.post("/topup/order", verifyRiderToken, applyIdempotency(), validate(topupOrderSchema), createTopupOrder)
r.post("/topup/verify", verifyRiderToken, validate(topupVerifySchema), topupOrderVerify)

export default r
