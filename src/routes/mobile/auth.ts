import { Router } from "express"
import { logout, refresh, sendOtp, verifyOtp } from "../../controllers/mobile/mobileAuth.js"
import { mobileLoginSchema, otpVerifySchema, riderRefreshSchema } from "../../validation/auth.js"
import { validate } from "../../middleware/validate.js"

const r = Router()

r.post("/otp/send", validate(mobileLoginSchema), sendOtp)
r.post("/otp/verify", validate(otpVerifySchema), verifyOtp)
r.post("/refresh", validate(riderRefreshSchema), refresh)
r.post("/logout", validate(riderRefreshSchema), logout)

export default r
