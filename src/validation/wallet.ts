import { z } from "zod"

export const MIN_TOPUP = 50
export const MAX_TOPUP = 5000

export const topupOrderSchema = z.object({
  amount: z.number().int().min(MIN_TOPUP).max(MAX_TOPUP),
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
