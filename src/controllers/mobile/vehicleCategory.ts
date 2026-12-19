import type { Request, Response } from "express"
import { prisma } from "../../database/prisma.js"
import { currentRateInclude, withCurrentRate } from "../../services/rates.js"
import { success } from "../../utils/http.js"

export const listVehicleCategories = async (_req: Request, res: Response) => {
  const categories = await prisma.vehicleCategory.findMany({
    orderBy: { name: "asc" },
    include: currentRateInclude(),
  })
  const items = categories
    .map((category) => withCurrentRate(category))
    .filter((category) => category.currentRate !== null)
    .map((category) => ({
      id: category.id,
      name: category.name,
      baseFarePaise: category.currentRate!.baseFarePaise,
      ratePerMinutePaise: category.currentRate!.ratePerMinutePaise,
      idleRatePerMinutePaise: category.currentRate!.idleRatePerMinutePaise,
      effectiveFrom: category.currentRate!.effectiveFrom,
    }))
  success(res, { items })
}
