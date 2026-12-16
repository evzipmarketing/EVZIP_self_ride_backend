import { z } from "zod"

export const savePushTokenSchema = z.object({
  token: z.string().min(1).max(255),
})
