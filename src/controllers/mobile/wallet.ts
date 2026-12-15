import type { NextFunction, Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import { envConfig } from "../../config/env.js"
import { success } from "../../utils/http.js"
import { createRazorpayOrder, verifyPayment } from "../../services/payments.js"
import { nextTick } from "node:process"
import { AppError } from "../../utils/errors.js"
import { da } from "zod/locales"

export const createTopupOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const riderId = req.rider!.id
        const amount = req.body.amount as number

        const rpOrder = await createRazorpayOrder({ amount, riderId })
        await prisma.paymentOrder.create(
          { 
              data: { 
                  riderId, 
                  razorpayOrderId: rpOrder.id, 
                  amount 
              } 
          }
        )
    
        success(
          res, 
          { 
              orderId: rpOrder.id, 
              amount,  
              keyId: envConfig.RAZORPAY_KEY_ID 
          },
          201
        )
    } catch (error) {
        next(error)
    }
}

export const topupOrderVerify = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const {orderId, paymentId, signature} = req.body
        const riderId = req.rider!.id

        const check = await prisma.paymentOrder.findUnique({ where: { riderId, razorpayOrderId: orderId}})
        if (!check) throw new AppError("order id doesnt exist on rider", 404)
        
        if (verifyPayment(paymentId, orderId, signature)){
            const payment = await prisma.paymentOrder.update({
                where:{ riderId, razorpayOrderId: orderId},
                data:{razorpayPaymentId: paymentId, paidAt: new Date()},
                select: {amount: true}
            })
            success(res, {amount : payment.amount}, 200)
        }else{
            throw new AppError("verification failed")
        }


    } catch (error) {
        next(error)
    }
}
