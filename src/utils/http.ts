import type { Response } from "express"

export const success = <T>(res: Response, data: T, status = 200) => {
  return res.status(status).json({ data })
}
