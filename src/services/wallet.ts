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
      // already credited by an earlier verify or webhook: return current balance, will not credit again
      const wallet = await tx.wallet.findUnique({ where: { riderId: input.riderId } })
      const topupBalancePaise = wallet?.topupBalancePaise ?? 0
      const referralBalancePaise = wallet?.referralBalancePaise ?? 0
      return {
        amountPaise: order.amountPaise,
        balancePaise: topupBalancePaise + referralBalancePaise,
        topupBalancePaise,
        referralBalancePaise,
      }
    }

    const wallet = await tx.wallet.update({
      where: { riderId: input.riderId },
      data: { topupBalancePaise: { increment: order.amountPaise } },
    })
    const balancePaise = wallet.topupBalancePaise + wallet.referralBalancePaise

    await tx.walletLedger.create({
      data: {
        walletId: wallet.id,
        type: "CREDIT",
        refType: "TOPUP",
        refId: input.paymentId,
        amountPaise: order.amountPaise,
        balanceAfterPaise: balancePaise,
      },
    })

    return {
      amountPaise: order.amountPaise,
      balancePaise,
      topupBalancePaise: wallet.topupBalancePaise,
      referralBalancePaise: wallet.referralBalancePaise,
    }
  })
}
