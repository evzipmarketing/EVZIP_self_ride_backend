import type { Request, Response, NextFunction } from "express"
import { prisma } from "../database/prisma.js"
import { redisGet } from "../config/redis.js"
import { verifyAccessToken, verifyRiderAccessToken } from "../utils/jwt.js"
import { AppError } from "../utils/errors.js"

export const verifyToken = async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization
  if (!header?.startsWith("Bearer ")) {
    throw new AppError("Unauthorized", 401)
  }

  let decoded: ReturnType<typeof verifyAccessToken>
  try {
    decoded = verifyAccessToken(header.slice(7))
  } catch (err: any) {
    if (err?.name === "TokenExpiredError") {
      throw new AppError("TOKEN_EXPIRED", 401)
    }
    throw new AppError("Invalid token", 403)
  }

  const session = await redisGet(`session:${decoded.userId}`)
  if (!session.ok) {
    throw new AppError("Session service unavailable", 503)
  }
  if (session.value !== decoded.sessionId) {
    throw new AppError("Session expired", 401)
  }

  const user = await prisma.opsUser.findUnique({
    where: { id: decoded.userId },
    include: { role: { include: { permissions: true } } },
  })
  if (!user) {
    throw new AppError("User no longer exists", 401)
  }
  if (user.status !== "ACTIVE") {
    throw new AppError("Account is not active", 403)
  }

  req.user = {
    id: user.id,
    name: user.name,
    role: user.role.name,
    status: user.status,
    permissions: user.role.permissions.map((permission) => `${permission.resource}:${permission.action}`),
  }
  next()
}

export const verifyRiderToken = async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization
  if (!header?.startsWith("Bearer ")) {
    throw new AppError("Unauthorized", 401)
  }

  let decoded: ReturnType<typeof verifyRiderAccessToken>
  try {
    decoded = verifyRiderAccessToken(header.slice(7))
  } catch (err: any) {
    if (err?.name === "TokenExpiredError") {
      throw new AppError("TOKEN_EXPIRED", 401)
    }
    throw new AppError("Invalid token", 403)
  }

  const session = await redisGet(`session:app:${decoded.userId}`)
  if (!session.ok) {
    throw new AppError("Session service unavailable", 503)
  }
  if (session.value !== decoded.sessionId) {
    throw new AppError("Session expired", 401)
  }

  const rider = await prisma.rider.findUnique({ where: { id: decoded.userId } })
  if (!rider) {
    throw new AppError("User no longer exists", 401)
  }
  if (rider.status !== "ACTIVE") {
    throw new AppError("Account is not active", 403)
  }

  req.rider = {
    id: rider.id,
    phone: rider.phone,
    name: rider.name,
    email: rider.email,
    status: rider.status,
  }
  next()
}