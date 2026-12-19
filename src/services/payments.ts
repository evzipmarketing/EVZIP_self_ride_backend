import { createHmac, timingSafeEqual } from "node:crypto";
import { envConfig } from "../config/env.js"
import { AppError } from "../utils/errors.js"

const RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders"

type RazorpayOrder = { id: string; amount: number; currency: string; status: string }

export const createRazorpayOrder = async (input: { amountPaise: number; riderId: string }) => {
  const auth = Buffer.from(`${envConfig.RAZORPAY_KEY_ID}:${envConfig.RAZORPAY_KEY_SECRET}`).toString("base64")
  let response: Response
  try {
    response = await fetch(RAZORPAY_ORDERS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: "INR",
        notes: { riderId: input.riderId },
      }),
      signal: AbortSignal.timeout(5000),
    })
  } catch (err) {
    console.error("Razorpay order create failed", err)
    throw new AppError("Could not create payment order", 502)
  }

  const data = (await response.json().catch(() => null)) as (RazorpayOrder & { error?: { description?: string } }) | null
  if (!response.ok || !data?.id) {
    console.error("Razorpay order create failed", response.status, data)
    throw new AppError("Could not create payment order", 502)
  }
  return data
}

export const verifyPayment = (razorpayPaymentId: string, orderId: string, razorpaySignature: string): boolean => {
  const expected = createHmac("sha256", envConfig.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${razorpayPaymentId}`)
    .digest("hex")
  const expectedBuf = Buffer.from(expected)
  const givenBuf = Buffer.from(razorpaySignature)
  if (expectedBuf.length !== givenBuf.length) return false
  return timingSafeEqual(expectedBuf, givenBuf)
}

export const verifyWebhookSignature = (rawBody: Buffer, signature: string): boolean => {
  const expected = createHmac("sha256", envConfig.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex")
  const expectedBuf = Buffer.from(expected)
  const givenBuf = Buffer.from(signature)
  if (expectedBuf.length !== givenBuf.length) return false
  return timingSafeEqual(expectedBuf, givenBuf)
}