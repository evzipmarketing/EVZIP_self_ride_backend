import { Router } from "express"

import auditRouter from "./audit.js"
import authRouter from "./auth.js"
import campaignsRouter from "./campaigns.js"
import hubsRouter from "./hubs.js"
import ledgerRouter from "./ledger.js"
import paymentsRouter from "./payments.js"
import rbacRoutes from "./rbac.js"
import ridersRouter from "./riders.js"
import ridesRouter from "./rides.js"
import usersRouter from "./users.js"
import vehicleCategoriesRouter from "./vehicleCategories.js"
import vehiclesRouter from "./vehicles.js"

const r = Router()

r.use("/auth", authRouter)

r.use("/rbac", rbacRoutes)

r.use("/users", usersRouter)

r.use("/riders", ridersRouter)

r.use("/payments", paymentsRouter)

r.use("/ledger", ledgerRouter)

r.use("/audit-logs", auditRouter)

r.use("/rides", ridesRouter)

r.use("/hubs", hubsRouter)

r.use("/vehicle-categories", vehicleCategoriesRouter)

r.use("/vehicles", vehiclesRouter)

r.use("/campaigns", campaignsRouter)

export default r

