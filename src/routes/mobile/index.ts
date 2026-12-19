import { Router } from "express"

import authRouter from "./auth.js"
import pushRouter from "./push.js"
import referralRouter from "./referral.js"
import vehicleCategoriesRouter from "./vehicleCategories.js"
import walletRouter from "./wallet.js"

const r = Router()

r.use("/auth", authRouter)
r.use("/wallet", walletRouter)
r.use("/push", pushRouter)
r.use("/referral", referralRouter)
r.use("/vehicle-categories", vehicleCategoriesRouter)
export default r
