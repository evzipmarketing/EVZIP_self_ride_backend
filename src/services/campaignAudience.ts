import type { CampaignAudience, Prisma } from "../generated/prisma/client.js"
import { prisma } from "../database/prisma.js"

const EXCLUDED_STATUSES = ["DELETED", "TERMINATED", "BLACKLISTED"] as const

export type AudienceRider = {
  id: string
  pushToken: string
}

function audienceWhere(
  audience: CampaignAudience,
  riderIds: string[],
): Prisma.RiderWhereInput {
  const base: Prisma.RiderWhereInput = {
    pushToken: { not: null },
    promoNotificationsEnabled: true,
  }

  switch (audience) {
    case "ALL_RIDERS":
      return {
        ...base,
        status: { notIn: [...EXCLUDED_STATUSES] },
      }
    case "ACTIVE_RIDERS":
      return {
        ...base,
        status: "ACTIVE",
      }
    case "SPECIFIC_IDS":
      return {
        ...base,
        id: { in: riderIds },
      }
    default: {
      const _exhaustive: never = audience
      return _exhaustive
    }
  }
}

/**
 * Cursor page of riders for a campaign audience (orderBy id, take 500).
 * Always requires pushToken + promoNotificationsEnabled.
 */
export async function fetchAudiencePage(input: {
  audience: CampaignAudience
  riderIds: string[]
  cursorRiderId?: string | null
  take?: number
}): Promise<AudienceRider[]> {
  const take = input.take ?? 500
  const where = audienceWhere(input.audience, input.riderIds)

  const rows = await prisma.rider.findMany({
    where,
    select: { id: true, pushToken: true },
    orderBy: { id: "asc" },
    take,
    ...(input.cursorRiderId
      ? { cursor: { id: input.cursorRiderId }, skip: 1 }
      : {}),
  })

  return rows
    .filter((r): r is { id: string; pushToken: string } => Boolean(r.pushToken))
    .map((r) => ({ id: r.id, pushToken: r.pushToken }))
}
