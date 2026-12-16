import { Expo, type ExpoPushMessage, type ExpoPushTicket } from "expo-server-sdk"
import { prisma } from "../database/prisma.js"
import { AppError } from "../utils/errors.js"

const expo = new Expo()

export type SendPushInput = {
  pushToken: string
  title: string
  body: string
  channelId?: "ride-updates" | "promotions"
  data?: Record<string, unknown>
  /** When true and channel is promotions, skip if rider opted out (looked up by token). */
  respectPromoPreference?: boolean
}

function tokenSuffix(token: string): string {
  return token.length <= 8 ? "***" : `…${token.slice(-8)}`
}

async function clearStalePushToken(pushToken: string): Promise<void> {
  await prisma.rider.updateMany({
    where: { pushToken },
    data: { pushToken: null },
  })
}

function ticketIndicatesDeviceGone(ticket: ExpoPushTicket): boolean {
  if (ticket.status !== "error") return false
  const err = "details" in ticket ? ticket.details?.error : undefined
  return err === "DeviceNotRegistered"
}

/**
 * Sends one Expo push. Validates token; clears Rider.pushToken on DeviceNotRegistered.
 */
export async function sendPushNotification(input: SendPushInput): Promise<{ tickets: ExpoPushTicket[] }> {
  const { pushToken, title, body, channelId, data, respectPromoPreference = true } = input

  if (!Expo.isExpoPushToken(pushToken)) {
    throw new AppError("Invalid Expo push token", 400)
  }

  if (respectPromoPreference && channelId === "promotions") {
    const rider = await prisma.rider.findFirst({
      where: { pushToken },
      select: { promoNotificationsEnabled: true },
    })
    if (rider && !rider.promoNotificationsEnabled) {
      return { tickets: [] }
    }
  }

  const message: ExpoPushMessage = {
    to: pushToken,
    sound: "default",
    title,
    body,
    data: data ?? {},
    ...(channelId ? { channelId } : {}),
  }

  const chunks = expo.chunkPushNotifications([message])
  const tickets: ExpoPushTicket[] = []

  try {
    for (const chunk of chunks) {
      const chunkTickets = await expo.sendPushNotificationsAsync(chunk)
      tickets.push(...chunkTickets)
    }
  } catch (error) {
    console.error("Expo push send failed", { token: tokenSuffix(pushToken), error })
    throw new AppError("Could not send push notification", 502)
  }

  for (const ticket of tickets) {
    if (ticketIndicatesDeviceGone(ticket)) {
      console.warn("Expo DeviceNotRegistered; clearing push token", { token: tokenSuffix(pushToken) })
      await clearStalePushToken(pushToken)
    } else if (ticket.status === "error") {
      console.warn("Expo push ticket error", {
        token: tokenSuffix(pushToken),
        message: ticket.message,
        details: "details" in ticket ? ticket.details : undefined,
      })
    }
  }

  return { tickets }
}
