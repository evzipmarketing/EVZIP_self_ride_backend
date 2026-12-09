/// <reference types="node" />
import "dotenv/config"
import { defineConfig } from "prisma/config"

// Placeholder keeps `prisma generate` working before a DB exists. Set DATABASE_URL for real use.
const databaseUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "postgresql://localhost:5432/placeholder"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: databaseUrl },
})
