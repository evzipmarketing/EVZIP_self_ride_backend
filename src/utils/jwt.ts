import jwt from "jsonwebtoken"
import { envConfig } from "../config/env.js"

export type AccessPayload = { userId: string; sessionId: string; role: string }
export type RefreshPayload = { userId: string; sessionId: string }

export const signAccessToken = (payload: AccessPayload) => {
  return jwt.sign(payload, envConfig.JWT_SECRET, { expiresIn: "4h" })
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
