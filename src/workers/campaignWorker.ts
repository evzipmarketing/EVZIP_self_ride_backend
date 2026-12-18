import { prisma } from "../database/prisma.js"
import { fetchAudiencePage } from "../services/campaignAudience.js"
import { sendPushNotificationBatch } from "../services/notificationService.js"
import { isQuietHoursIst, nextQuietHoursEndIst } from "../utils/quietHours.js"

const TICK_MS = 60_000
const PAGE_SIZE = 500

let intervalHandle: ReturnType<typeof setInterval> | null = null
let running = false

async function bumpQuietHoursCampaigns(now: Date): Promise<void> {
  if (!isQuietHoursIst(now)) return

  const due = await prisma.campaign.findMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { lte: now },
    },
    select: { id: true, expiresAt: true },
  })

  const nextAt = nextQuietHoursEndIst(now)

  for (const campaign of due) {
    if (campaign.expiresAt && nextAt >= campaign.expiresAt) {
      await prisma.campaign.updateMany({
        where: { id: campaign.id, status: "SCHEDULED" },
        data: { status: "EXPIRED", completedAt: now },
      })
      continue
    }
    await prisma.campaign.updateMany({
      where: { id: campaign.id, status: "SCHEDULED" },
      data: { scheduledAt: nextAt },
    })
  }
}

async function claimNextCampaign(now: Date): Promise<string | null> {
  const candidate = await prisma.campaign.findFirst({
    where: {
      status: "SCHEDULED",
      scheduledAt: { lte: now },
      expiresAt: { gt: now },
    },
    orderBy: { scheduledAt: "asc" },
    select: { id: true },
  })
  if (!candidate) return null

  const claimed = await prisma.campaign.updateMany({
    where: {
      id: candidate.id,
      status: "SCHEDULED",
      scheduledAt: { lte: now },
      expiresAt: { gt: now },
    },
    data: {
      status: "PROCESSING",
      startedAt: now,
      lastError: null,
    },
  })

  return claimed.count === 1 ? candidate.id : null
}

async function processCampaign(campaignId: string): Promise<void> {
  while (true) {
    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } })
    if (!campaign) return

    if (campaign.status === "CANCELLED") {
      return
    }

    const now = new Date()
    if (!campaign.expiresAt || campaign.expiresAt <= now) {
      await prisma.campaign.updateMany({
        where: { id: campaignId, status: "PROCESSING" },
        data: { status: "EXPIRED", completedAt: now },
      })
      return
    }

    if (campaign.status !== "PROCESSING") {
      return
    }

    const ttlSeconds = Math.floor((campaign.expiresAt.getTime() - now.getTime()) / 1000)
    if (ttlSeconds <= 0) {
      await prisma.campaign.updateMany({
        where: { id: campaignId, status: "PROCESSING" },
        data: { status: "EXPIRED", completedAt: now },
      })
      return
    }

    const page = await fetchAudiencePage({
      audience: campaign.audience,
      riderIds: campaign.riderIds,
      cursorRiderId: campaign.cursorRiderId,
      take: PAGE_SIZE,
    })

    if (page.length === 0) {
      await prisma.campaign.updateMany({
        where: { id: campaignId, status: "PROCESSING" },
        data: { status: "SENT", completedAt: new Date() },
      })
      return
    }

    const { outcomes } = await sendPushNotificationBatch(
      page.map((rider) => ({
        pushToken: rider.pushToken,
        title: campaign.title,
        body: campaign.body,
        channelId: "promotions",
        ttlSeconds,
        data: { screen: campaign.screen },
      })),
    )

    let sentDelta = 0
    let failedDelta = 0
    for (const outcome of outcomes) {
      if (outcome.ok) sentDelta += 1
      else failedDelta += 1
    }

    const lastRiderId = page[page.length - 1]!.id

    await prisma.campaign.updateMany({
      where: { id: campaignId, status: "PROCESSING" },
      data: {
        sentCount: { increment: sentDelta },
        failedCount: { increment: failedDelta },
        cursorRiderId: lastRiderId,
      },
    })

    if (page.length < PAGE_SIZE) {
      await prisma.campaign.updateMany({
        where: { id: campaignId, status: "PROCESSING" },
        data: { status: "SENT", completedAt: new Date() },
      })
      return
    }
  }
}

async function tick(): Promise<void> {
  if (running) return
  running = true
  try {
    const now = new Date()
    await bumpQuietHoursCampaigns(now)

    const campaignId = await claimNextCampaign(new Date())
    if (!campaignId) return

    try {
      await processCampaign(campaignId)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error("Campaign worker failed", { campaignId, error })
      await prisma.campaign.updateMany({
        where: { id: campaignId, status: "PROCESSING" },
        data: {
          status: "FAILED",
          lastError: message.slice(0, 500),
          completedAt: new Date(),
        },
      })
    }
  } finally {
    running = false
  }
}

export function startCampaignWorker(): void {
  if (intervalHandle) return
  console.log("Campaign worker started (interval 60s)")
  void tick()
  intervalHandle = setInterval(() => {
    void tick()
  }, TICK_MS)
}

export function stopCampaignWorker(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle)
    intervalHandle = null
  }
}
