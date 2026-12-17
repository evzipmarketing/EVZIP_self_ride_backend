import { Router } from "express"
import { logout, me, refresh, sendOtp, updateMe, verifyOtp } from "../../controllers/mobile/mobileAuth.js"
import { mobileLoginSchema, otpVerifySchema, riderRefreshSchema, updateProfileSchema } from "../../validation/auth.js"
import { validate } from "../../middleware/validate.js"
import { verifyRiderToken } from "../../middleware/verifyToken.js"

const r = Router()

r.get("/me", verifyRiderToken, me)
r.patch("/me", verifyRiderToken, validate(updateProfileSchema), updateMe)
r.post("/otp/send", validate(mobileLoginSchema), sendOtp)
r.post("/otp/verify", validate(otpVerifySchema), verifyOtp)
r.post("/refresh", validate(riderRefreshSchema), refresh)
r.post("/logout", validate(riderRefreshSchema), logout)

export default r
