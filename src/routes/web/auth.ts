import { Router } from "express"
import { webLogin, webLogout, webMe, webRefresh } from "../../controllers/web/webAuth.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { webLoginSchema } from "../../validation/auth.js"

const r = Router()

r.post("/login", validate(webLoginSchema), webLogin)
r.get("/me", verifyToken, webMe)
r.post("/refresh", webRefresh)
r.post("/logout", webLogout)


export default r
