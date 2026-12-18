import app from "./app.js"
import { envConfig } from "./config/env.js"
import { prisma } from "./database/prisma.js"
import { redis } from "./config/redis.js"
import { startCampaignWorker, stopCampaignWorker } from "./workers/campaignWorker.js"

const server = app.listen(envConfig.PORT, () => {
  console.log(`API listening on port ${envConfig.PORT}`)
  startCampaignWorker()
})

const shutdown = async () => {
  stopCampaignWorker()
  server.close()
  await Promise.allSettled([prisma.$disconnect(), redis.quit()])
  process.exit(0)
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)
