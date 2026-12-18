import type { NextFunction, Request, Response } from "express"
import { success } from "../../utils/http.js"
import { envConfig } from "../../config/env.js"
import { redis, redisDel, redisGet, redisSet } from "../../config/redis.js"
import { AppError } from "../../utils/errors.js"
import { randomUUID } from "node:crypto"
import { Msg91SendOtpResp, Msg91VerifyOtpResp } from "../../types/otp.js"
import { prisma } from "../../database/prisma.js"
import { applyReferralInTx, validateReferralCode } from "../../services/referral.js"
import {
  getRiderProfile,
  issueRiderTokens,
  refreshRiderAccess,
  revokeRiderSession,
  updateRiderProfile,
} from "../../services/riderAuth.js"

const MSG91_AUTH_KEY = envConfig.MSG91_AUTH_KEY
const MSG91_OTP_TEMPLATE_ID = envConfig.MSG91_OTP_TEMPLATE_ID

export const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    success(res, await getRiderProfile(req.rider!.id))
  } catch (error) {
    next(error)
  }
}

export const refresh = async (req: Request, res: Response) => {
  success(res, await refreshRiderAccess(req.body.refreshToken))
}

export const logout = async (req: Request, res: Response) => {
  await revokeRiderSession(req.body.refreshToken)
  success(res, { message: "Logged out" })
}

export const updateMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email } = req.body as { name: string | null; email: string | null }
    success(res, await updateRiderProfile(req.rider!.id, { name, email }))
  } catch (error) {
    next(error)
  }
}

export const sendOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, referralCode } = req.body as { phone: string; referralCode?: string }
    if (referralCode) {
      const existingRider = await prisma.rider.findUnique({ where: { phone }, select: { id: true } })
      if (existingRider) {
        throw new AppError("Account already exists. Login without referral code", 400)
      }
      await validateReferralCode(referralCode)
    }
    const endpoint = `https://control.msg91.com/api/v5/otp?template_id=${MSG91_OTP_TEMPLATE_ID}&mobile=91${phone}&otp_length=6&otp_expiry=5`

    //cooldown
    const cooldownKey = `cd:otp:${phone}`
    const acquired = await redis.set(cooldownKey, "1", {
      expiration: { type: "EX", value: 15 },
      condition: "NX",
    })
    if (acquired !== "OK" ) {
      const ttl = await redis.ttl(`cd:otp:${phone}`);
      throw new AppError(`Wait ${Math.max(ttl, 1)}s before retrying`, 429);
    }
    
    //rate limit req , 5 per hour
    const hourKey = `rl:otp:${phone}:${Math.floor(Date.now() / 3600000)}`;
    const count = await redis.incr(hourKey);
    if (count === 1) await redis.expire(hourKey, 3600);
    if (count > 5) {
      await redisDel(cooldownKey)
      throw new AppError("Too many OTP requests this hour", 429)
    }

    const response = await fetch(
      endpoint, 
      { 
        method: "POST", 
        headers: { authkey: MSG91_AUTH_KEY },
        signal: AbortSignal.timeout(5000) 
      }
    );

    const data = (await response.json().catch(() => null)) as Msg91SendOtpResp | null
    if (data?.type !== "success") {
      console.error("MSG91 otp send failed", response.status, data)
      await redisDel(cooldownKey)
      throw new AppError("Could not send OTP", 502)
    }

    const sessionId = randomUUID()
    const key = `otp:session:${sessionId}`
    const value = JSON.stringify(referralCode ? { phone, referralCode } : { phone })

    const ok = await redisSet(key, value, 300)
    if (!ok) {
      await redisDel(cooldownKey)
      throw new AppError("failed to set session in redis for otp send", 500)
    }

    success(res, { sessionId, expiresIn: 300})
  } catch (error) {
    next(error)
  }
}

export const verifyOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { otp, sessionId } = req.body
    const sessionKey = `otp:session:${sessionId}`
    const result = await redisGet(sessionKey)
    if(!result.ok || !result.value) throw new AppError("Couldnt find session, resend otp", 404) 
    
    const sessionData = JSON.parse(result.value) as { phone: string; referralCode?: string }
    const referralCode = sessionData.referralCode

    const attemptsKey = `otp:attempts:${sessionId}`
    const attempts = await redis.incr(attemptsKey)
    if (attempts === 1) await redis.expire(attemptsKey, 300)
    if (attempts > 5) {
      await redisDel(`otp:session:${sessionId}`)
      await redisDel(attemptsKey)
      throw new AppError("Too many attempts, resend OTP", 429)
    }

    const endpoint = `https://control.msg91.com/api/v5/otp/verify?otp=${otp}&mobile=91${sessionData.phone}`
    const response = await fetch(
      endpoint, 
      { 
        headers: { authkey: MSG91_AUTH_KEY },
        signal: AbortSignal.timeout(5000) 
      }
    );

    const data = (await response.json().catch(() => null)) as Msg91VerifyOtpResp | null
    if (data?.type !== "success") {
      if (data?.message === "OTP not match") throw new AppError("Invalid OTP", 401)
      if (data?.message === "OTP expired") throw new AppError("OTP expired, resend OTP", 410)
      if (data?.message === "Mobile no. not found") throw new AppError("OTP expired, resend OTP", 410)
      console.error("MSG91 verify failed", response.status, data)
      throw new AppError("Could not verify OTP", 502)
    }

    await redisDel(sessionKey)
    await redisDel(attemptsKey)

    const existing = await prisma.rider.findUnique({ where: { phone: sessionData.phone }, select: { id: true } })
    if (existing && referralCode) {
      throw new AppError("Referral code can only be used for new accounts", 400)
    }
    const rider = existing
      ? await prisma.rider.update({ where: { id: existing.id }, data: { lastLoginAt: new Date() } })
      : await prisma.$transaction(async (tx) => {
          const created = await tx.rider.create({
            data: {
              phone: sessionData.phone,
              lastLoginAt: new Date(),
              wallet: { create: {} },
            },
          })
          if (referralCode) {
            await applyReferralInTx(tx, created.id, referralCode)
          }
          return created
        })

    success(res, await issueRiderTokens(rider))
  } catch (error) {
    next(error)
  }
}