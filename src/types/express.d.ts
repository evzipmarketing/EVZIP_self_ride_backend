import type { UserContext } from "./user.js"

declare global {
  namespace Express {
    interface Request {
      user?: UserContext
    }
  }
}

export {}
