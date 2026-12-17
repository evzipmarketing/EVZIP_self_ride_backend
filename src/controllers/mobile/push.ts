import type { NextFunction, Request, Response } from "express"
import { Expo } from "expo-server-sdk"
import { prisma } from "../../database/prisma.js"
import { envConfig } from "../../config/env.js"
import { success } from "../../utils/http.js"
import { AppError } from "../../utils/errors.js"
import { sendPushNotification } from "../../services/notificationService.js"

export const savePushToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const riderId = req.rider!.id
    const token = req.body.token as string

    if (!Expo.isExpoPushToken(token)) {
      throw new AppError("Invalid Expo push token", 400)
    }

    await prisma.$transaction([
      prisma.rider.updateMany({
        where: { pushToken: token, NOT: { id: riderId } },
        data: { pushToken: null },
      }),
      prisma.rider.update({
        where: { id: riderId },
        data: { pushToken: token },
      }),
    ])

    success(res, { saved: true })
  } catch (error) {
    next(error)
  }
}

export const clearPushToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const riderId = req.rider!.id
    await prisma.rider.update({
      where: { id: riderId },
      data: { pushToken: null },
    })
    success(res, { cleared: true })
  } catch (error) {
    next(error)
  }
}

export const sendTestPush = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (envConfig.NODE_ENV !== "development") {
      throw new AppError("Not found", 404)
    }

    const riderId = req.rider!.id
    const rider = await prisma.rider.findUnique({
      where: { id: riderId },
      select: { pushToken: true },
    })

    if (!rider?.pushToken) {
      throw new AppError("No push token registered for this rider", 400)
    }

    const result = await sendPushNotification({
      pushToken: rider.pushToken,
      title: "Coupon Unlocked",
      body: "You have a new EVZIP offer waiting in your wallet.",
      channelId: "promotions",
      data: { screen: "wallet" },
      respectPromoPreference: true,
    })

    success(res, { sent: result.tickets.length > 0, ticketCount: result.tickets.length })
  } catch (error) {
    next(error)
  }
}
