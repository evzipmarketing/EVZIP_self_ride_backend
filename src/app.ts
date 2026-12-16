import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import helmet from "helmet"
import morgan from "morgan"
import { envConfig } from "./config/env.js"
import { errorHandler } from "./middleware/errorHandler.js"
import { AppError } from "./utils/errors.js"
import apiRoutes from "./routes/index.js"
import { razorpayWebhook } from "./controllers/mobile/webhook.js"

const app = express()
const origins = envConfig.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean)

app.use(helmet())
app.use(cors({ 
    origin: origins, 
    credentials: true, 
    allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"] 
}))

// Razorpay signs the raw request body, so this route must be mounted before express.json()
app.post("/mobile/payments/webhook", express.raw({ type: "application/json" }), razorpayWebhook)

app.use(express.json())
app.use(cookieParser())
app.use(morgan("dev"))

app.get("/health", (_req, res) => { res.json({ status: "ok" }) })
app.use("/", apiRoutes)
app.use((_req, _res, next) => next(new AppError("Not found", 404)))

app.use(errorHandler)

export default app
