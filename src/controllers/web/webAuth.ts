import type { Request, Response } from "express"
import bcrypt from "bcryptjs"
import { prisma } from "../../database/prisma.js"
import { issueTokens, refreshAccess, revokeSession } from "../../services/auth.js"
import { clearRefreshCookie } from "../../utils/cookies.js"
import { success } from "../../utils/http.js"
import { AppError } from "../../utils/errors.js"
import { logAudit } from "../../utils/audit.js"

export const webLogin = async (req: Request, res: Response) => {
  const { phone, password } = req.body
  const user = await prisma.opsUser.findUnique({ where: { phone: String(phone) }, include: { role: true } })
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false
  if (!user || !valid) {
    throw new AppError("Invalid phone or password", 401)
  }
  if (user.status !== "ACTIVE") {
    throw new AppError(`Account is ${user.status.toLowerCase()}. Contact admin.`, 403)
  }
  await prisma.opsUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
  await logAudit({ 
    req, 
    action: "LOGIN", 
    resource: "OpsUser", 
    resourceId: user.id, 
    summary: `${user.role.name} ${user.phone} logged in` 
  })
  success(res, await issueTokens(user, "web", res))
}

export const webMe = (req: Request, res: Response) => {
  success(res, { user: req.user })
}

export const webRefresh = async (req: Request, res: Response) => {
  const token = req.cookies?.refresh_token
  if (!token) {
    throw new AppError("Refresh token missing", 401)
  }
  success(res, await refreshAccess(token))
}

export const webLogout = async (req: Request, res: Response) => {
  const token = req.cookies?.refresh_token
  if (token) {
    await revokeSession(token)
  }
  clearRefreshCookie(res)
  success(res, { message: "Logged out" })
}
