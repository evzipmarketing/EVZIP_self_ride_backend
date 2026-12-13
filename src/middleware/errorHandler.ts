import type { Request, Response, NextFunction } from "express"
import { AppError } from "../utils/errors.js"
import { envConfig } from "../config/env.js"

export const errorHandler = (err: any, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    return next(err)
  }

  let status = 500
  let message = "Internal Server Error"

  if (err instanceof AppError) {
    status = err.statusCode
    message = err.message
  } else if (err?.code === "P2002") {
    status = 409
    message = "Already exists"
  } else if (err?.code === "P2025") {
    status = 404
    message = "Not found"
  }

  if (status >= 500) {
    console.error(err)
  } else if (envConfig.NODE_ENV !== "production") {
    console.warn(`${status} ${message}`)
  }

  return res.status(status).json({ message })
}
