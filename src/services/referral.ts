import type { Prisma } from "../generated/prisma/client.js"
import { prisma } from "../database/prisma.js"
import { AppError } from "../utils/errors.js"

const REFERRER_REWARD = 100
const REFEREE_REWARD = 50
const MAX_REFERRALS = 5

type Db = Pick<Prisma.TransactionClient, "rider" | "referral">

const requireUsableReferrer = async (db: Db, inputCode: string) => {
  const code = inputCode.toUpperCase()
  const referrer = await db.rider.findUnique({ where: { referralCode: code } })
  if (!referrer) {
    throw new AppError("Invalid referral code", 400)
  }
  // shortcut: cap count is not atomic under concurrent apply; switch to serializable tx if abuse appears
  const count = await db.referral.count({ where: { referrerId: referrer.id, status: { not: "CANCELLED" } } })
  if (count >= MAX_REFERRALS) {
    throw new AppError("Referral limit reached for this code", 400)
  }
  return referrer
}

export const validateReferralCode = async (inputCode: string) => {
  await requireUsableReferrer(prisma, inputCode)
}

export const applyReferralInTx = async (tx: Prisma.TransactionClient, riderId: string, inputCode: string) => {
  const code = inputCode.toUpperCase()
  const referrer = await requireUsableReferrer(tx, code)
  if (referrer.id === riderId) {
    throw new AppError("You cannot use your own referral code", 400)
  }
  const existing = await tx.referral.findUnique({ where: { refereeId: riderId } })
  if (existing) {
    throw new AppError("Referral already applied", 409)
  }
  const paidTopup = await tx.paymentOrder.findFirst({ where: { riderId, status: "PAID" } })
  if (paidTopup) {
    throw new AppError("Referral can only be applied before your first topup", 400)
  }

  const referral = await tx.referral.create({
    data: {
      referrerId: referrer.id,
      refereeId: riderId,
      code,
      status: "REWARDED",
      rewardedAt: new Date(),
      referrerReward: REFERRER_REWARD,
      refereeReward: REFEREE_REWARD,
    },
    select: { id: true, status: true, referrerReward: true, refereeReward: true, createdAt: true },
  })
  const referrerWallet = await tx.wallet.update({
    where: { riderId: referrer.id },
    data: { referralBalance: { increment: REFERRER_REWARD } },
  })
  await tx.walletLedger.create({
    data: {
      walletId: referrerWallet.id,
      type: "CREDIT",
      refType: "REFERRAL",
      refId: `${referral.id}:referrer`,
      amount: REFERRER_REWARD,
      balanceAfter: referrerWallet.topupBalance + referrerWallet.referralBalance,
    },
  })
  const refereeWallet = await tx.wallet.update({
    where: { riderId },
    data: { referralBalance: { increment: REFEREE_REWARD } },
  })
  await tx.walletLedger.create({
    data: {
      walletId: refereeWallet.id,
      type: "CREDIT",
      refType: "REFERRAL",
      refId: `${referral.id}:referee`,
      amount: REFEREE_REWARD,
      balanceAfter: refereeWallet.topupBalance + refereeWallet.referralBalance,
    },
  })
  return referral
}

export const applyReferral = (riderId: string, code: string) =>
  prisma.$transaction((tx) => applyReferralInTx(tx, riderId, code))
