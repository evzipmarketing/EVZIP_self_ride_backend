import type { Request, Response } from "express"
import { randomInt } from "node:crypto"
import { prisma } from "../../database/prisma.js"
import { applyReferral as applyReferralService } from "../../services/referral.js"
import { success } from "../../utils/http.js"
import { AppError } from "../../utils/errors.js"
import type { ApplyReferralInput } from "../../validation/referral.js"

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const CODE_LENGTH = 7

const generateCode = () =>
  Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")

const getOrCreateReferralCode = async (riderId: string) => {
  const existing = await prisma.rider.findUnique({ where: { id: riderId }, select: { referralCode: true } })
  if (existing?.referralCode) {
    return existing.referralCode
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const rider = await prisma.rider.update({
        where: { id: riderId },
        data: { referralCode: generateCode() },
        select: { referralCode: true },
      })
      return rider.referralCode!
    } catch (error: any) {
      if (error?.code !== "P2002") {
        throw error
      }
      const current = await prisma.rider.findUnique({ where: { id: riderId }, select: { referralCode: true } })
      if (current?.referralCode) {
        return current.referralCode
      }
    }
  }
  throw new AppError("Could not generate referral code", 500)
}

export const getReferral = async (req: Request, res: Response) => {
  const riderId = req.rider!.id
  const code = await getOrCreateReferralCode(riderId)
  const referrals = await prisma.referral.findMany({
    where: { referrerId: riderId },
    select: { status: true, referrerRewardPaise: true },
  })
  const rewarded = referrals.filter((referral) => referral.status === "REWARDED")
  success(res, {
    code,
    referredCount: referrals.filter((referral) => referral.status !== "CANCELLED").length,
    rewardedCount: rewarded.length,
    totalEarnedPaise: rewarded.reduce((sum, referral) => sum + referral.referrerRewardPaise, 0),
  })
}

export const applyReferral = async (req: Request, res: Response) => {
  const riderId = req.rider!.id
  const { code } = req.body as ApplyReferralInput
  const referral = await applyReferralService(riderId, code)
  success(res, { referral }, 201)
}
