import { Router } from "express"
import { me, sendOtp } from "../../controllers/mobileAuth.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { mobileLoginSchema } from "../../validation/auth.js"
import { validate } from "../../middleware/validate.js"

const r = Router()

r.get("/me", verifyToken, me)
r.post("/otp/send", validate(mobileLoginSchema), sendOtp)

export default r
