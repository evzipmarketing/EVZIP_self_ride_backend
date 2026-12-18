import { z } from "zod"

export const applyReferralSchema = z.object({
  code: z.string().trim().min(4).max(12).transform((value) => value.toUpperCase()),
}).strict()

export type ApplyReferralInput = z.infer<typeof applyReferralSchema>
