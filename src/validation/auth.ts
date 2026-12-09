import { z } from "zod"

const phone = z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit phone number")

export const webLoginSchema = z.object({
  phone,
  password: z.string().min(1),
})

export const mobileLoginSchema = z.object({
  phone
})