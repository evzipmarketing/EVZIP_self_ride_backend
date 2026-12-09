import type { Request, Response, NextFunction } from "express"
import type { ZodType } from "zod"
import { AppError } from "../utils/errors.js"

type Source = "body" | "params" | "query"

export const validate = (schema: ZodType, source: Source = "body") => (req: Request, _res: Response, next: NextFunction) => {
  const result = schema.safeParse(req[source])
  if (!result.success) {
    const message = result.error.issues.map((issue) => `${issue.path.join(".") || source}: ${issue.message}`).join("; ")
    return next(new AppError(message, 400))
  }
  if (source === "query") {
    Object.defineProperty(req, "query", { value: result.data, writable: true, configurable: true, enumerable: true })
  } else {
    (req as any)[source] = result.data
  }
  next()
}
