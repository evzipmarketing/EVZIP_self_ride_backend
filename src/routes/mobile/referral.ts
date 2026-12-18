import { Router } from "express"
import { applyReferral, getReferral } from "../../controllers/mobile/referral.js"
import { validate } from "../../middleware/validate.js"
import { verifyRiderToken } from "../../middleware/verifyToken.js"
import { applyReferralSchema } from "../../validation/referral.js"

const r = Router()

r.get("/", verifyRiderToken, getReferral)
r.post("/apply", verifyRiderToken, validate(applyReferralSchema), applyReferral)

export default r
