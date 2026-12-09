import app from "./app.js"
import { envConfig } from "./config/env.js"
import { prisma } from "./database/prisma.js"
import { redis } from "./config/redis.js"

const server = app.listen(envConfig.PORT, () => console.log(`API listening on http://localhost:${envConfig.PORT}`))

const shutdown = async () => {
  server.close()
  await Promise.allSettled([prisma.$disconnect(), redis.quit()])
  process.exit(0)
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)
