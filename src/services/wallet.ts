import { prisma } from "../database/prisma.js"
import { AppError } from "../utils/errors.js"

export const topupWallet = async (input: { riderId: string; orderId: string; paymentId: string }) => {
  return prisma.$transaction(async (tx) => {
    const order = await tx.paymentOrder.findUnique({ where: { razorpayOrderId: input.orderId } })
    if (!order || order.riderId !== input.riderId) {
      throw new AppError("Payment order not found", 404)
    }
    if (order.status === "FAILED") {
      throw new AppError("Payment order failed.", 409)
    }

    const claim = await tx.paymentOrder.updateMany({
      where: { razorpayOrderId: input.orderId, riderId: input.riderId, status: "CREATED" },
      data: { status: "PAID", razorpayPaymentId: input.paymentId, paidAt: new Date() },
    })

    if (claim.count === 0) {
      // already credited by an earlier verify or webhook: return current balance, do not credit again
      const wallet = await tx.wallet.findUnique({ where: { riderId: input.riderId } })
      const topupBalance = wallet?.topupBalance ?? 0
      const referralBalance = wallet?.referralBalance ?? 0
      return { amount: order.amount, balance: topupBalance + referralBalance, topupBalance, referralBalance }
    }

    const wallet = await tx.wallet.update({
      where: { riderId: input.riderId },
      data: { topupBalance: { increment: order.amount } },
    })
    const balance = wallet.topupBalance + wallet.referralBalance

    await tx.walletLedger.create({
      data: {
        walletId: wallet.id,
        type: "CREDIT",
        refType: "TOPUP",
        refId: input.paymentId,
        amount: order.amount,
        balanceAfter: balance,
      },
    })

    return { amount: order.amount, balance, topupBalance: wallet.topupBalance, referralBalance: wallet.referralBalance }
  })
}
