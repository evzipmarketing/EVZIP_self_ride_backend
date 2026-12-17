import { Router } from "express"

import authRouter from "./auth.js"
import pushRouter from "./push.js"
import walletRouter from "./wallet.js"

const r = Router()

r.use("/auth", authRouter)
r.use("/wallet", walletRouter)
r.use("/push", pushRouter)
export default r
