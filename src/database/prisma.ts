import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/prisma/client.js"
import { envConfig } from "../config/env.js"

const adapter = new PrismaPg({ connectionString: envConfig.DATABASE_URL, max: 10 })
export const prisma = new PrismaClient({ adapter })
