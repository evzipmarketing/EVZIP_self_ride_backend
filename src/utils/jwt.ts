import jwt from "jsonwebtoken"
import { envConfig } from "../config/env.js"

export type AccessPayload = { userId: string; sessionId: string; role: string }
export type RefreshPayload = { userId: string; sessionId: string }
export type RiderTokenPayload = { userId: string; sessionId: string }

export const signAccessToken = (payload: AccessPayload) => {
  return jwt.sign(payload, envConfig.JWT_SECRET, { expiresIn: "3h" })
}

export const signRefreshToken = (payload: RefreshPayload) => {
  return jwt.sign(payload, envConfig.JWT_REFRESH_SECRET, { expiresIn: "7d" })
}

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, envConfig.JWT_SECRET) as AccessPayload
}

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, envConfig.JWT_REFRESH_SECRET) as RefreshPayload
}

export const signRiderAccessToken = (payload: RiderTokenPayload) => {
  return jwt.sign(payload, envConfig.JWT_SECRET, { expiresIn: "30m" })
}

export const signRiderRefreshToken = (payload: RiderTokenPayload) => {
  return jwt.sign(payload, envConfig.JWT_REFRESH_SECRET, { expiresIn: "14d" })
}

export const verifyRiderAccessToken = (token: string) => {
  return jwt.verify(token, envConfig.JWT_SECRET) as RiderTokenPayload
}

export const verifyRiderRefreshToken = (token: string) => {
  return jwt.verify(token, envConfig.JWT_REFRESH_SECRET) as RiderTokenPayload
}
