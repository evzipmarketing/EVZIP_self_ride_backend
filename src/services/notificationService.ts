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

export type BatchPushMessage = {
  pushToken: string
  title: string
  body: string
  channelId?: "ride-updates" | "promotions"
  data?: Record<string, unknown>
  /** Seconds until expiry for Expo TTL; omit if none. */
  ttlSeconds?: number
}

export type BatchPushOutcome = {
  pushToken: string
  ok: boolean
  deviceGone: boolean
}

/**
 * Sends many Expo pushes in SDK chunks (~100). Clears Rider.pushToken on DeviceNotRegistered.
 * Returns per-token outcomes aligned to input order (invalid tokens count as failed, not sent).
 */
export async function sendPushNotificationBatch(
  messages: BatchPushMessage[],
): Promise<{ outcomes: BatchPushOutcome[]; tickets: ExpoPushTicket[] }> {
  const outcomes: BatchPushOutcome[] = []
  const tickets: ExpoPushTicket[] = []
  const validMessages: ExpoPushMessage[] = []
  const validTokens: string[] = []

  for (const msg of messages) {
    if (!Expo.isExpoPushToken(msg.pushToken)) {
      outcomes.push({ pushToken: msg.pushToken, ok: false, deviceGone: false })
      continue
    }
    const expoMessage: ExpoPushMessage = {
      to: msg.pushToken,
      sound: "default",
      title: msg.title,
      body: msg.body,
      data: msg.data ?? {},
      ...(msg.channelId ? { channelId: msg.channelId } : {}),
      ...(typeof msg.ttlSeconds === "number" && msg.ttlSeconds > 0 ? { ttl: msg.ttlSeconds } : {}),
    }
    validMessages.push(expoMessage)
    validTokens.push(msg.pushToken)
  }

  if (validMessages.length === 0) {
    return { outcomes, tickets }
  }

  const chunks = expo.chunkPushNotifications(validMessages)
  let ticketOffset = 0

  try {
    for (const chunk of chunks) {
      const chunkTickets = await expo.sendPushNotificationsAsync(chunk)
      tickets.push(...chunkTickets)

      for (let i = 0; i < chunkTickets.length; i++) {
        const ticket = chunkTickets[i]!
        const pushToken = validTokens[ticketOffset + i]!
        const deviceGone = ticketIndicatesDeviceGone(ticket)
        if (deviceGone) {
          console.warn("Expo DeviceNotRegistered; clearing push token", { token: tokenSuffix(pushToken) })
          await clearStalePushToken(pushToken)
        } else if (ticket.status === "error") {
          console.warn("Expo push ticket error", {
            token: tokenSuffix(pushToken),
            message: ticket.message,
            details: "details" in ticket ? ticket.details : undefined,
          })
        }
        outcomes.push({
          pushToken,
          ok: ticket.status === "ok",
          deviceGone,
        })
      }
      ticketOffset += chunkTickets.length
    }
  } catch (error) {
    console.error("Expo push batch send failed", { count: validMessages.length, error })
    throw new AppError("Could not send push notification batch", 502)
  }

  return { outcomes, tickets }
}
