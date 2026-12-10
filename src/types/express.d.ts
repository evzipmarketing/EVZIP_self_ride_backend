import type { RiderContext, UserContext } from "./user.js"

declare global {
  namespace Express {
    interface Request {
      user?: UserContext
      rider?: RiderContext
    }
  }
}

export {}
