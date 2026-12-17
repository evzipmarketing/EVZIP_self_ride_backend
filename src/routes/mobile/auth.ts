import { Router } from "express"
import { getMe, logout, refresh, sendOtp, updateMe, verifyOtp } from "../../controllers/mobile/mobileAuth.js"
import {
  mobileLoginSchema,
  otpVerifySchema,
  riderRefreshSchema,
  updateRiderProfileSchema,
} from "../../validation/auth.js"
import { validate } from "../../middleware/validate.js"
import { verifyRiderToken } from "../../middleware/verifyToken.js"

const r = Router()

r.post("/otp/send", validate(mobileLoginSchema), sendOtp)
r.post("/otp/verify", validate(otpVerifySchema), verifyOtp)
r.post("/refresh", validate(riderRefreshSchema), refresh)
r.post("/logout", validate(riderRefreshSchema), logout)
r.get("/me", verifyRiderToken, getMe)
r.patch("/me", verifyRiderToken, validate(updateRiderProfileSchema), updateMe)

export default r
