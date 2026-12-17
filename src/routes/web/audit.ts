import { Router } from "express"
import { listAuditLogs } from "../../controllers/web/audit.js"
import { authorize } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import { listAuditLogsQuerySchema } from "../../validation/audit.js"

const r = Router()

r.get("/", verifyToken, authorize("auditLog", "read"), validate(listAuditLogsQuerySchema, "query"), listAuditLogs)

export default r
