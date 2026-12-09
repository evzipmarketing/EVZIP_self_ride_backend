import { Router } from "express"
import mobileRoutes from "./mobile/index.js"
import webRoutes from "./web/index.js"

const r = Router()

r.use("/mobile", mobileRoutes)
r.use("/web", webRoutes)

export default r
