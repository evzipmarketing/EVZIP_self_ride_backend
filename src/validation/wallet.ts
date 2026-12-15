import { z } from "zod"

export const MIN_TOPUP = 50
export const MAX_TOPUP = 5000

export const topupOrderSchema = z.object({
  amount: z.number().int().min(MIN_TOPUP).max(MAX_TOPUP),
})
