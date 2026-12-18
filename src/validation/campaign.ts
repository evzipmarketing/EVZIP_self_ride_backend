import { z } from "zod"

const campaignScreenSchema = z.enum(["home", "wallet", "profile"])
const campaignAudienceSchema = z.enum(["ALL_RIDERS", "ACTIVE_RIDERS", "SPECIFIC_IDS"])

const riderIdSchema = z.string().uuid()

function refineAudienceRiderIds(
  data: { audience: z.infer<typeof campaignAudienceSchema>; riderIds?: string[] },
  ctx: z.RefinementCtx,
) {
  if (data.audience === "SPECIFIC_IDS") {
    if (!data.riderIds || data.riderIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["riderIds"],
        message: "riderIds required and non-empty for SPECIFIC_IDS",
      })
    }
  } else if (data.riderIds && data.riderIds.length > 0) {
    ctx.addIssue({
      code: "custom",
      path: ["riderIds"],
      message: "riderIds only allowed for SPECIFIC_IDS",
    })
  }
}

export const createCampaignSchema = z
  .object({
    title: z.string().trim().min(1, "title is required").max(100),
    body: z.string().trim().min(1, "body is required").max(500),
    screen: campaignScreenSchema,
    audience: campaignAudienceSchema,
    riderIds: z.array(riderIdSchema).optional(),
    scheduledAt: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
    status: z.enum(["DRAFT"]).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    refineAudienceRiderIds(data, ctx)
  })

export const updateCampaignSchema = z
  .object({
    title: z.string().trim().min(1, "title is required").max(100).optional(),
    body: z.string().trim().min(1, "body is required").max(500).optional(),
    screen: campaignScreenSchema.optional(),
    audience: campaignAudienceSchema.optional(),
    riderIds: z.array(riderIdSchema).optional(),
    scheduledAt: z.coerce.date().optional().nullable(),
    expiresAt: z.coerce.date().optional().nullable(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.audience !== undefined) {
      refineAudienceRiderIds({ audience: data.audience, riderIds: data.riderIds }, ctx)
    }
  })

export const scheduleCampaignSchema = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    body: z.string().trim().min(1).max(500).optional(),
    screen: campaignScreenSchema.optional(),
    audience: campaignAudienceSchema.optional(),
    riderIds: z.array(riderIdSchema).optional(),
    scheduledAt: z.coerce.date(),
    expiresAt: z.coerce.date(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const now = Date.now()
    if (data.scheduledAt.getTime() < now - 60_000) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledAt"],
        message: "scheduledAt must be now or in the future",
      })
    }
    if (data.expiresAt <= data.scheduledAt) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "expiresAt must be after scheduledAt",
      })
    }
    if (data.audience !== undefined) {
      refineAudienceRiderIds({ audience: data.audience, riderIds: data.riderIds }, ctx)
    }
  })

export const listCampaignsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(["DRAFT", "SCHEDULED", "PROCESSING", "SENT", "CANCELLED", "EXPIRED", "FAILED"])
    .optional(),
})

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>
export type ScheduleCampaignInput = z.infer<typeof scheduleCampaignSchema>
export type ListCampaignsQuery = z.infer<typeof listCampaignsQuerySchema>
