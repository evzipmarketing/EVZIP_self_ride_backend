import { Router } from "express";

import authRouter from "./auth.js"
import hubsRouter from "./hubs.js"
import rbacRoutes from "./rbac.js"
import vehiclesRouter from "./vehicles.js"

const r = Router()

r.use("/auth", authRouter)

r.use("/rbac", rbacRoutes)

r.use("/hubs", hubsRouter)

r.use("/vehicles", vehiclesRouter)

export default r