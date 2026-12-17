import { randomUUID } from "node:crypto"
import { prisma } from "../database/prisma.js"
import { redisDel, redisGet, redisSet } from "../config/redis.js"
import { signRiderAccessToken, signRiderRefreshToken, verifyRiderRefreshToken } from "../utils/jwt.js"
import { AppError } from "../utils/errors.js"

const sessionTtl = 14 * 24 * 60 * 60

export type RiderAuthUser = {
  id: string
  phone: string
  name: string | null
  email: string | null
  status: string
}

export const publicRider = (rider: RiderAuthUser) => ({
  id: rider.id,
  phone: rider.phone,
  name: rider.name,
  email: rider.email,
  status: rider.status,
})

export const getRiderProfile = async (riderId: string) => {
  const rider = await prisma.rider.findUnique({ where: { id: riderId } })
  if (!rider) {
    throw new AppError("User no longer exists", 401)
  }
  if (rider.status !== "ACTIVE") {
    throw new AppError("Account is not active", 403)
  }
  return { user: publicRider(rider) }
}

export const updateRiderProfile = async (
  riderId: string,
  input: { name: string | null; email: string | null }
) => {
  try {
    const rider = await prisma.rider.update({
      where: { id: riderId },
      data: {
        name: input.name,
        email: input.email,
      },
    })
    return { user: publicRider(rider) }
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code: string }).code === "P2002"
    ) {
      throw new AppError("Email is already in use", 409)
    }
    throw error
  }
}

export const issueRiderTokens = async (rider: RiderAuthUser) => {
  const sessionId = randomUUID()
  const saved = await redisSet(`session:app:${rider.id}`, sessionId, sessionTtl)
  if (!saved) {
    throw new AppError("Session service unavailable", 503)
  }
  const accessToken = signRiderAccessToken({ userId: rider.id, sessionId })
  const refreshToken = signRiderRefreshToken({ userId: rider.id, sessionId })
  return { accessToken, refreshToken, user: publicRider(rider) }
}

export const refreshRiderAccess = async (token: string) => {
  let decoded
  try {
    decoded = verifyRiderRefreshToken(token)
  } catch {
    throw new AppError("Invalid refresh token", 403)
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
  const accessToken = signRiderAccessToken({ userId: rider.id, sessionId: decoded.sessionId })
  return { accessToken, user: publicRider(rider) }
}

export const revokeRiderSession = async (token: string) => {
  try {
    const decoded = verifyRiderRefreshToken(token)
    await redisDel(`session:app:${decoded.userId}`)
  } catch {
    // Expired or invalid token; nothing to revoke.
  }
}
