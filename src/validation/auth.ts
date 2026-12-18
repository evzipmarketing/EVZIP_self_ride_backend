import { z } from "zod"

const phone = z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit phone number")

export const webLoginSchema = z.object({
  phone,
  password: z.string().min(1),
})

export const mobileLoginSchema = z.object({
  phone,
  referralCode: z.string().trim().min(4).max(12).transform((value) => value.toUpperCase()).optional(),
})

export const otpVerifySchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter 6-digit OTP"),
  sessionId: z.uuidv4(),
})

export const riderRefreshSchema = z.object({
  refreshToken: z.string().min(1),
})

/** Matches FE `toProfileUpdatePayload`: empty fields become null. */
export const updateRiderProfileSchema = z.object({
  name: z.union([z.string().trim().min(2, "Enter at least 2 characters").max(80), z.null()]),
  email: z.union([
    z.string().trim().email("Enter a valid email").max(120),
    z.null(),
  ]),
})
