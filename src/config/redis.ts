import { createClient } from "redis"
import { envConfig } from "./env.js"

export const redis = createClient({ url: envConfig.REDIS_URL })
redis.on("error", (err) => console.error("Redis error", err))
void redis.connect().catch((err) => console.error("Redis connect failed", err))

export type RedisGetResult = { ok: true; value: string | null } | { ok: false }

export const redisGet = async (key: string): Promise<RedisGetResult> => {
  try {
    return { ok: true, value: await redis.get(key) }
  } catch {
    return { ok: false }
  }
}

export const redisSet = async (key: string, value: string, ttlSeconds: number) => {
  try {
    await redis.set(key, value, { expiration: { type: "EX", value: ttlSeconds } })
    return true
  } catch {
    return false
  }
}

export const redisDel = async (key: string) => {
  try {
    await redis.del(key)
    return true
  } catch {
    return false
  }
}
