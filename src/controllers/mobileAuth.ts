import type { NextFunction, Request, Response } from "express"
import { success } from "../utils/http.js"
import { envConfig } from "../config/env.js"
import { redis, redisDel, redisSet } from "../config/redis.js"
import { AppError } from "../utils/errors.js"
import { randomUUID } from "node:crypto"
import { OtpResp } from "../types/otp.js"

export const me = async (req: Request, res: Response) => {
  success(res, { user: req.user })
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
      throw new AppError(`Wait ${ttl}s before retrying`, 429);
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
      throw new AppError(`faild to send otp. msg = ${data.Status}`, 502)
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
    
  } catch (error) {
    next(error)
  }
}