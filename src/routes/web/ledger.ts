import { Router } from "express"
import { listLedger } from "../../controllers/web/ledger.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { listLedgerQuerySchema } from "../../validation/ledger.js"

const r = Router()

r.get("/", verifyToken, authorize("ledger", "read"), validate(listLedgerQuerySchema, "query"), listLedger)

export default r
