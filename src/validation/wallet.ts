import { z } from "zod"

export const MIN_TOPUP_PAISE = 5000
export const MAX_TOPUP_PAISE = 500000

export const topupOrderSchema = z.object({
  amountPaise: z.number().int().min(MIN_TOPUP_PAISE).max(MAX_TOPUP_PAISE),
})

export const topupVerifySchema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().min(1),
})

export const topupsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).optional(),
})
