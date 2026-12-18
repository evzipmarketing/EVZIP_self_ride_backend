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

export const authorizeAny =
  (checks: Array<[AppResource, AppAction]>) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401)
    }
    const ok = checks.some(([resource, action]) =>
      req.user!.permissions.includes(`${resource}:${action}`),
    )
    if (!ok) {
      const needed = checks.map(([r, a]) => `${r}:${a}`).join(" or ")
      throw new AppError(`Forbidden: missing ${needed}`, 403)
    }
    next()
  }
