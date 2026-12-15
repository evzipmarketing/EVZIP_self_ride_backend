import type { NextFunction, Request, Response } from "express"
import { redis } from "../config/redis.js"
import { AppError } from "../utils/errors.js"

const LUA_SCRIPT = `
local s = redis.call('HGET', KEYS[1], 'status')
if not s then
  redis.call('HSET', KEYS[1], 'status', 'in_progress')
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  return 'new'
elseif s == 'done' then
  return redis.call('HGET', KEYS[1], 'resp')
else
  return 'in_progress'
end
`

const DONE_TTL_MS = 60 * 60 * 1000
const MAX_KEY_LENGTH = 128

export const applyIdempotency = (inFlightTtlSeconds = 60) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const riderId = req.rider?.id
    if (!riderId) throw new AppError("Rider id missing in idempotency middleware", 400)

    const header = req.headers["idempotency-key"]
    if (typeof header !== "string" || header.length === 0 || header.length > MAX_KEY_LENGTH) {
      throw new AppError("Valid idempotency-key header is required", 400)
    }

    const key = `idem:rider:${riderId}:${header}`

    let result: unknown
    try {
      result = await redis.eval(LUA_SCRIPT, { keys: [key], arguments: [String(inFlightTtlSeconds * 1000)] })
    } catch (err) {
      console.error("Idempotency middleware: Redis error, allowing request through", err)
      return next()
    }

    if (result === "new") {
      const originalJson = res.json.bind(res)
      res.json = ((body: unknown) => {
        // restore first so a second call can never write twice
        res.json = originalJson

        if (res.statusCode >= 400) {
          void redis.del(key).catch((err) => console.error("Idempotency middleware: failed to clear key", err))
        } else {
          void redis
            .multi()
            .hSet(key, { status: "done", resp: JSON.stringify({ code: res.statusCode, body }) })
            .pExpire(key, DONE_TTL_MS)
            .exec()
            .catch((err) => console.error("Idempotency middleware: failed to store response", err))
        }

        return originalJson(body)
      }) as typeof res.json

      return next()
    }

    if (result === "in_progress") {
      throw new AppError("A request with this idempotency key is already in progress", 409)
    }

    if (typeof result !== "string") {
      throw new AppError("Idempotency record is incomplete for this key", 409)
    }

    try {
      const stored = JSON.parse(result) as { code: number; body: unknown }
      return res.status(stored.code).json(stored.body)
    } catch {
      throw new AppError("Idempotency record is invalid for this key", 409)
    }
  }
}
