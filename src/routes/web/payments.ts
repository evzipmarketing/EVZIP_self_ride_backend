import { Router } from "express"
import { listPayments } from "../../controllers/web/payment.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { listPaymentsQuerySchema } from "../../validation/payment.js"

const r = Router()

r.get("/", verifyToken, authorize("payment", "read"), validate(listPaymentsQuerySchema, "query"), listPayments)

export default r
