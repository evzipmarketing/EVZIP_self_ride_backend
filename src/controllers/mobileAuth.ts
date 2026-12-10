import type { NextFunction, Request, Response } from "express"
import { success } from "../utils/http.js"
import { envConfig } from "../config/env.js"
import { redis, redisDel, redisGet, redisSet } from "../config/redis.js"
import { AppError } from "../utils/errors.js"
import { randomUUID } from "node:crypto"
import { OtpResp } from "../types/otp.js"
import { prisma } from "../database/prisma.js"
import { issueRiderTokens, refreshRiderAccess, revokeRiderSession } from "../services/riderAuth.js"

export const me = async (req: Request, res: Response) => {
  success(res, { user: req.rider })
}

export const refresh = async (req: Request, res: Response) => {
  success(res, await refreshRiderAccess(req.body.refreshToken))
}

export const logout = async (req: Request, res: Response) => {
  await revokeRiderSession(req.body.refreshToken)
  success(res, { message: "Logged out" })
}

export const sendOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const otpApi = envConfig.OTP_API_KEY
    const phone = req.body.phone as string
    const endpoint = `https://2factor.in/API/V1/${otpApi}/SMS/${"+91"+phone}/AUTOGEN`

    //cooldown
    const cooldownKey = `cd:otp:${phone}`
    const acquired = await redis.set(cooldownKey, "1", {
      expiration: { type: "EX", value: 30 },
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

    const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) {
      await redisDel(cooldownKey)
      throw new AppError("Could not send OTP", 502)
    }

    const data = (await response.json()) as OtpResp
    if (data.Status != "Success" || !data.Details) {
      console.error("2Factor send failed", data)
      await redisDel(cooldownKey)
      throw new AppError(`failed to send otp. msg = ${data.Status}`, 502)
    }

    const sessionId = randomUUID()
    const key = `otp:session:${sessionId}`
    const value = JSON.stringify({ phone, otpProviderSessionId: data.Details })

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
    const {otp, sessionId} = req.body 

    const sessionKey = `otp:session:${sessionId}`
    const result = await redisGet(sessionKey)
    if(!result.ok || !result.value) throw new AppError("Couldnt find session, resend otp", 404) 
    
    const sessionData = JSON.parse(result.value) as {otpProviderSessionId: string, phone: string}

    const attemptsKey = `otp:attempts:${sessionId}`
    const attempts = await redis.incr(attemptsKey)
    if (attempts === 1) await redis.expire(attemptsKey, 300)
    if (attempts > 5) {
      await redisDel(`otp:session:${sessionId}`)
      await redisDel(attemptsKey)
      throw new AppError("Too many attempts, resend OTP", 429)
    }

    const otpApi = envConfig.OTP_API_KEY
    const endpoint = `https://2factor.in/API/V1/${otpApi}/SMS/VERIFY/${sessionData.otpProviderSessionId}/${otp}`
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) {
      await redis.decr(attemptsKey)
      throw new AppError("Could not send verification request", 502)
    }

    const data = (await response.json()) as OtpResp
    if (data.Status !== "Success") {
      if (data.Details === "OTP Expired") {
        throw new AppError("OTP expired, resend OTP", 410)
      }
      console.error(data)
      throw new AppError("Invalid OTP", 401)
    }

    await redisDel(sessionKey)
    await redisDel(attemptsKey)

    const rider = await prisma.rider.upsert({
      where:{
        phone: sessionData.phone
      },
      create:{
        phone: sessionData.phone,
        lastLoginAt: new Date()
      },
      update:{lastLoginAt: new Date()}
    })

    success(res, await issueRiderTokens(rider))
  } catch (error) {
    next(error)
  }
}