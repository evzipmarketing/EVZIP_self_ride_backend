import type { Request, Response, NextFunction } from "express"
import type { AppResource, AppAction } from "../registry/perm.js"
import { AppError } from "../utils/errors.js"

export const authorize = (resource: AppResource, action: AppAction) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401)
  }
  const permission = `${resource}:${action}`
  if (!req.user.permissions.includes(permission)) {
    throw new AppError(`Forbidden: missing ${permission}`, 403)
  }
  next()
}
