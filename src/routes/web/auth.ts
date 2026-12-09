import { Router } from "express"
import { webLogin, webLogout, webRefresh } from "../../controllers/webAuth.js"
import { me } from "../../controllers/mobileAuth.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { validate } from "../../middleware/validate.js"
import { webLoginSchema } from "../../validation/auth.js"

const r = Router()

r.post("/login", validate(webLoginSchema), webLogin)
r.post("/refresh", webRefresh)
r.post("/logout", webLogout)
r.get("/me", verifyToken, me)

export default r
