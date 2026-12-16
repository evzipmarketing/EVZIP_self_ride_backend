import { Router } from "express"
import { verifyRiderToken } from "../../middleware/verifyToken.js"
import { validate } from "../../middleware/validate.js"
import { savePushTokenSchema } from "../../validation/push.js"
import { clearPushToken, savePushToken, sendTestPush } from "../../controllers/mobile/push.js"

const r = Router()

r.post("/token", verifyRiderToken, validate(savePushTokenSchema), savePushToken)
r.delete("/token", verifyRiderToken, clearPushToken)
r.post("/test", verifyRiderToken, sendTestPush)

export default r
