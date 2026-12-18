import type { Request, Response } from "express"
import type { CampaignAudience, Prisma } from "../../generated/prisma/client.js"
import { prisma } from "../../database/prisma.js"
import { AppError } from "../../utils/errors.js"
import { success } from "../../utils/http.js"
import { logAudit } from "../../utils/audit.js"
import type {
  CreateCampaignInput,
  ListCampaignsQuery,
  ScheduleCampaignInput,
  UpdateCampaignInput,
} from "../../validation/campaign.js"

function normalizeRiderIds(audience: CampaignAudience, riderIds?: string[]): string[] {
  if (audience === "SPECIFIC_IDS") {
    if (!riderIds || riderIds.length === 0) {
      throw new AppError("riderIds required and non-empty for SPECIFIC_IDS", 400)
    }
    return [...new Set(riderIds)]
  }
  return []
}

function assertAudienceRiderIds(audience: CampaignAudience, riderIds: string[]) {
  if (audience === "SPECIFIC_IDS" && riderIds.length === 0) {
    throw new AppError("riderIds required and non-empty for SPECIFIC_IDS", 400)
  }
  if (audience !== "SPECIFIC_IDS" && riderIds.length > 0) {
    throw new AppError("riderIds only allowed for SPECIFIC_IDS", 400)
  }
}

export const createCampaign = async (req: Request, res: Response) => {
  const input = req.body as CreateCampaignInput
  const actorId = req.user?.id
  if (!actorId) throw new AppError("Unauthorized", 401)

  const audience = input.audience
  const riderIds = normalizeRiderIds(audience, input.riderIds)
  assertAudienceRiderIds(audience, riderIds)

  const campaign = await prisma.campaign.create({
    data: {
      title: input.title,
      body: input.body,
      screen: input.screen,
      audience,
      riderIds,
      status: "DRAFT",
      scheduledAt: input.scheduledAt ?? null,
      expiresAt: input.expiresAt ?? null,
      createdById: actorId,
    },
  })

  await logAudit({
    req,
    action: "CREATE",
    resource: "Campaign",
    resourceId: campaign.id,
    summary: `${req.user?.name ?? "Ops"} created campaign draft ${campaign.title}`,
    newData: campaign,
  })

  success(res, { campaign }, 201)
}

export const listCampaigns = async (req: Request, res: Response) => {
  const { page, limit, status } = req.query as unknown as ListCampaignsQuery
  const where: Prisma.CampaignWhereInput = {}
  if (status) where.status = status

  const [total, items] = await Promise.all([
    prisma.campaign.count({ where }),
    prisma.campaign.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        createdBy: { select: { id: true, name: true, phone: true } },
      },
    }),
  ])

  success(res, {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  })
}

export const getCampaign = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: {
      createdBy: { select: { id: true, name: true, phone: true } },
    },
  })
  if (!campaign) throw new AppError("Campaign not found", 404)
  success(res, { campaign })
}

export const updateCampaign = async (req: Request, res: Response) => {
  const input = req.body as UpdateCampaignInput
  const id = String(req.params.id)
  const existing = await prisma.campaign.findUnique({ where: { id } })
  if (!existing) throw new AppError("Campaign not found", 404)
  if (existing.status !== "DRAFT") {
    throw new AppError("Only DRAFT campaigns can be edited", 400)
  }

  const audience = (input.audience ?? existing.audience) as CampaignAudience
  const riderIds =
    input.riderIds !== undefined
      ? normalizeRiderIds(audience, input.riderIds)
      : normalizeRiderIds(audience, existing.riderIds)
  assertAudienceRiderIds(audience, riderIds)

  const campaign = await prisma.campaign.update({
    where: { id: existing.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.body !== undefined ? { body: input.body } : {}),
      ...(input.screen !== undefined ? { screen: input.screen } : {}),
      audience,
      riderIds,
      ...(input.scheduledAt !== undefined ? { scheduledAt: input.scheduledAt } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
    },
  })

  await logAudit({
    req,
    action: "UPDATE",
    resource: "Campaign",
    resourceId: campaign.id,
    summary: `${req.user?.name ?? "Ops"} updated campaign ${campaign.title}`,
    oldData: existing,
    newData: campaign,
  })

  success(res, { campaign })
}

export const scheduleCampaign = async (req: Request, res: Response) => {
  const input = req.body as ScheduleCampaignInput
  const id = String(req.params.id)
  const existing = await prisma.campaign.findUnique({ where: { id } })
  if (!existing) throw new AppError("Campaign not found", 404)
  if (existing.status !== "DRAFT" && existing.status !== "SCHEDULED") {
    throw new AppError("Only DRAFT or SCHEDULED campaigns can be (re)scheduled", 400)
  }

  const audience = (input.audience ?? existing.audience) as CampaignAudience
  const riderIds =
    input.riderIds !== undefined
      ? normalizeRiderIds(audience, input.riderIds)
      : normalizeRiderIds(audience, existing.riderIds)
  assertAudienceRiderIds(audience, riderIds)

  if (input.expiresAt <= input.scheduledAt) {
    throw new AppError("expiresAt must be after scheduledAt", 400)
  }

  const campaign = await prisma.campaign.update({
    where: { id: existing.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.body !== undefined ? { body: input.body } : {}),
      ...(input.screen !== undefined ? { screen: input.screen } : {}),
      audience,
      riderIds,
      scheduledAt: input.scheduledAt,
      expiresAt: input.expiresAt,
      status: "SCHEDULED",
      cursorRiderId: null,
      sentCount: 0,
      failedCount: 0,
      skippedCount: 0,
      startedAt: null,
      completedAt: null,
      lastError: null,
    },
  })

  await logAudit({
    req,
    action: "SCHEDULE",
    resource: "Campaign",
    resourceId: campaign.id,
    summary: `${req.user?.name ?? "Ops"} scheduled campaign ${campaign.title}`,
    oldData: existing,
    newData: campaign,
  })

  success(res, { campaign }, 202)
}

export const cancelCampaign = async (req: Request, res: Response) => {
  const id = String(req.params.id)
  const existing = await prisma.campaign.findUnique({ where: { id } })
  if (!existing) throw new AppError("Campaign not found", 404)
  if (existing.status !== "SCHEDULED" && existing.status !== "PROCESSING") {
    throw new AppError("Only SCHEDULED or PROCESSING campaigns can be cancelled", 400)
  }

  const result = await prisma.campaign.updateMany({
    where: {
      id: existing.id,
      status: { in: ["SCHEDULED", "PROCESSING"] },
    },
    data: {
      status: "CANCELLED",
      completedAt: new Date(),
    },
  })

  if (result.count === 0) {
    throw new AppError("Campaign could not be cancelled", 409)
  }

  const campaign = await prisma.campaign.findUniqueOrThrow({ where: { id: existing.id } })

  await logAudit({
    req,
    action: "CANCEL",
    resource: "Campaign",
    resourceId: campaign.id,
    summary: `${req.user?.name ?? "Ops"} cancelled campaign ${campaign.title}`,
    oldData: existing,
    newData: campaign,
  })

  success(res, { campaign })
}
