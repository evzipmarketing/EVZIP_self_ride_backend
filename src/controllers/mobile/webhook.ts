import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import { verifyWebhookSignature } from "../../services/payments.js"
import { topupWallet } from "../../services/wallet.js"
import { AppError } from "../../utils/errors.js"

type RazorpayWebhookEvent = {
    event: string
    payload?: {
        payment?: {
            entity?: {
                id: string
                order_id: string
                amount: number
                method?: string
                error_description?: string
            }
        }
    }
}

export const razorpayWebhook = async (req: Request, res: Response) => {
    const signature = req.headers["x-razorpay-signature"]
    if (typeof signature !== "string" || !Buffer.isBuffer(req.body) || !verifyWebhookSignature(req.body, signature)) {
        throw new AppError("Invalid webhook signature", 400)
    }

    const event = JSON.parse(req.body.toString("utf8")) as RazorpayWebhookEvent
    const payment = event.payload?.payment?.entity
    if (!payment?.order_id) {
        return res.json({ received: true })
    }

    const order = await prisma.paymentOrder.findUnique({ where: { razorpayOrderId: payment.order_id } })
    if (!order) {
        console.warn("Razorpay webhook: unknown order", payment.order_id, event.event)
        return res.json({ received: true })
    }

    if (event.event === "payment.captured") {
        if (payment.amount !== order.amount * 100) {
            console.error("Razorpay webhook: amount mismatch", { orderId: order.id, expected: order.amount * 100, got: payment.amount })
            return res.json({ received: true })
        }

        await topupWallet({ riderId: order.riderId, orderId: order.razorpayOrderId, paymentId: payment.id })
        if (payment.method) {
            await prisma.paymentOrder.update({ where: { id: order.id }, data: { method: payment.method } })
        }
    } else if (event.event === "payment.failed") {
        await prisma.paymentOrder.updateMany({
            where: { id: order.id, status: "CREATED" },
            data: { failureReason: payment.error_description ?? "Payment failed" },
        })
    }
    console.log("Razorpay webhook: \n", event)
    return res.json({ received: true })
}
