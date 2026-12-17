import type { Response } from "express"
import { randomUUID } from "node:crypto"
import { prisma } from "../database/prisma.js"
import { redisDel, redisGet, redisSet } from "../config/redis.js"
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt.js"
import { refreshCookieOptions } from "../utils/cookies.js"
import { AppError } from "../utils/errors.js"

export type AuthUser = { id: string; name: string; phone: string; email: string | null; status: string; role: { name: string } }
export type AuthTransport = "mobile" | "web"

const sessionTtl = 7 * 24 * 60 * 60

const publicUser = (user: AuthUser) => ({
  id: user.id,
  name: user.name,
  phone: user.phone,
  email: user.email,
  role: user.role.name,
  status: user.status,
})

export const issueTokens = async (user: AuthUser, transport: AuthTransport, res: Response) => {
  const sessionId = randomUUID()
  const saved = await redisSet(`session:${user.id}`, sessionId, sessionTtl)
  if (!saved) {
    throw new AppError("Session service unavailable", 503)
  }
  const accessToken = signAccessToken({ userId: user.id, sessionId, role: user.role.name })
  const refreshToken = signRefreshToken({ userId: user.id, sessionId })
  if (transport === "web") {
    res.cookie("refresh_token", refreshToken, refreshCookieOptions)
  }
  return { 
    accessToken, 
    refreshToken: transport === "mobile" ? refreshToken : undefined, 
    user: publicUser(user) 
  }
}

export const refreshAccess = async (token: string) => {
  let decoded
  try {
    decoded = verifyRefreshToken(token)
  } catch {
    throw new AppError("Invalid refresh token", 403)
  }
  const session = await redisGet(`session:${decoded.userId}`)
  if (!session.ok) {
    throw new AppError("Session service unavailable", 503)
  }
  if (session.value !== decoded.sessionId) {
    throw new AppError("Session expired", 401)
  }
  const user = await prisma.opsUser.findUnique({ where: { id: decoded.userId }, include: { role: true } })
  if (!user) {
    throw new AppError("User no longer exists", 401)
  }
  if (user.status !== "ACTIVE") {
    throw new AppError("Account is not active", 403)
  }
  const accessToken = signAccessToken({ userId: user.id, sessionId: decoded.sessionId, role: user.role.name })
  return { accessToken, user: publicUser(user) }
}

export const revokeSession = async (token: string) => {
  let decoded
  try {
    decoded = verifyRefreshToken(token)
  } catch {
    // Expired or invalid token; nothing to revoke.
    return
  }
  const removed = await redisDel(`session:${decoded.userId}`)
  if (!removed) {
    throw new AppError("Session service unavailable", 503)
  }
}
