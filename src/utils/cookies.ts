import type { Response } from "express"
import { envConfig } from "../config/env.js"

const isProd = envConfig.NODE_ENV === "production"

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax" as const,
  path: "/web/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

export const clearRefreshCookie = (res: Response) => {
  return res.clearCookie("refresh_token", { path: refreshCookieOptions.path })
}
