import type { NextFunction, Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import { envConfig } from "../../config/env.js"
import { success } from "../../utils/http.js"
import { createRazorpayOrder, verifyPayment } from "../../services/payments.js"
import { topupWallet } from "../../services/wallet.js"
import { AppError } from "../../utils/errors.js"

export const createTopupOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const riderId = req.rider!.id
        const amountPaise = req.body.amountPaise as number

        const rpOrder = await createRazorpayOrder({ amountPaise, riderId })
        await prisma.paymentOrder.create(
          { 
              data: { 
                  riderId, 
                  razorpayOrderId: rpOrder.id, 
                  amountPaise 
              } 
          }
        )
    
        success(
          res, 
          { 
              orderId: rpOrder.id, 
              amountPaise,  
              keyId: envConfig.RAZORPAY_KEY_ID 
          },
          201
        )
    } catch (error) {
        next(error)
    }
}

export const getWallet = async (req: Request, res: Response) => {
    const riderId = req.rider!.id
    const wallet = await prisma.wallet.findUnique({ where: { riderId } })
    if (!wallet) {
        throw new AppError("Wallet not found", 404)
    }

    success(res, {
        balancePaise: wallet.topupBalancePaise + wallet.referralBalancePaise,
        topupBalancePaise: wallet.topupBalancePaise,
        referralBalancePaise: wallet.referralBalancePaise,
    })
}

export const topupOrderVerify = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { orderId, paymentId, signature } = req.body
        const riderId = req.rider!.id

        if (!verifyPayment(paymentId, orderId, signature)) {
            throw new AppError("Invalid payment signature", 400)
        }

        const result = await topupWallet({ riderId, orderId, paymentId })
        success(res, result, 200)
    } catch (error) {
        next(error)
    }
}

export const listTopups = async (req: Request, res: Response) => {
    const riderId = req.rider!.id
    const { limit, cursor } = req.query as unknown as { limit: number; cursor?: string }

    const orders = await prisma.paymentOrder.findMany({
        where: { riderId, status: "PAID" },
        orderBy: [{ paidAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: { id: true, amountPaise: true, paidAt: true, razorpayPaymentId: true },
    })

    const hasMore = orders.length > limit
    const page = hasMore ? orders.slice(0, limit) : orders
    success(res, {
        items: page.map((order) => ({ paymentId: order.razorpayPaymentId, amountPaise: order.amountPaise, paidAt: order.paidAt })),
        nextCursor: hasMore ? page[page.length - 1].id : null,
    })
}