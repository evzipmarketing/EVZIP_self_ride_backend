import { Router } from "express";

import authRouter from "./auth.js"
import rbacRoutes from "./rbac.js"

const r = Router()

r.use("/auth", authRouter)

r.use("/rbac", rbacRoutes)

export default r