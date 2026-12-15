import { Router } from "express"

import authRouter from "./auth.js"
import walletRouter from "./wallet.js"

const r = Router()

r.use("/auth", authRouter)
r.use("/wallet", walletRouter)
export default r
