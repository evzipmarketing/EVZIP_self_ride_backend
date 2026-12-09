import { Router } from "express";

import authRouter from "./auth.js"

const r = Router()

//auth
r.use("/auth", authRouter)

export default r