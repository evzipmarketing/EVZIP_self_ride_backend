import type { CookieOptions, Response } from "express"
import { envConfig } from "../config/env.js"

const isProd = envConfig.NODE_ENV === "production"

export const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/web/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

export const clearRefreshCookie = (res: Response) => {
  const { httpOnly, secure, sameSite, path } = refreshCookieOptions
  return res.clearCookie("refresh_token", { httpOnly, secure, sameSite, path })
}
