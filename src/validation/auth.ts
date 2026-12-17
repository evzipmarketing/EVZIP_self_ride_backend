import { z } from "zod"

const phone = z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit phone number")

export const webLoginSchema = z.object({
  phone,
  password: z.string().min(1),
})

export const mobileLoginSchema = z.object({
  phone
})

export const otpVerifySchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter 6-digit OTP"),
  sessionId: z.uuidv4()
})

export const riderRefreshSchema = z.object({
  refreshToken: z.string().min(1),
})

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).nullable(),
  email: z.string().trim().email().max(120).nullable(),
})