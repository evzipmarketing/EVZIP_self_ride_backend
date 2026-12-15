import { Router } from "express"
import { webLogin, webLogout, webRefresh } from "../../controllers/web/webAuth.js"
import { validate } from "../../middleware/validate.js"
import { webLoginSchema } from "../../validation/auth.js"

const r = Router()

r.post("/login", validate(webLoginSchema), webLogin)
r.post("/refresh", webRefresh)
r.post("/logout", webLogout)


export default r
