import type { RateCharge } from "../generated/prisma/client.js"

export const currentRateInclude = (now = new Date()) => ({
  rates: {
    where: { isActive: true, effectiveFrom: { lte: now } },
    orderBy: { effectiveFrom: "desc" as const },
    take: 1,
  },
})

const pickCurrentRate = (rates: RateCharge[], now: Date) => {
  let current: RateCharge | null = null
  for (const rate of rates) {
    if (!rate.isActive || rate.effectiveFrom > now) {
      continue
    }
    if (!current || rate.effectiveFrom > current.effectiveFrom) {
      current = rate
    }
  }
  return current
}

export const withCurrentRate = <T extends { rates: RateCharge[] }>(category: T, now = new Date()) => {
  const { rates, ...rest } = category
  return { ...rest, currentRate: pickCurrentRate(rates, now) }
}
