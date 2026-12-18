import { Router } from "express"
import {
  cancelCampaign,
  createCampaign,
  getCampaign,
  listCampaigns,
  scheduleCampaign,
  updateCampaign,
} from "../../controllers/web/campaign.js"
import { authorize, authorizeAny } from "../../middleware/authorize.js"
import { validate } from "../../middleware/validate.js"
import { verifyToken } from "../../middleware/verifyToken.js"
import {
  createCampaignSchema,
  listCampaignsQuerySchema,
  scheduleCampaignSchema,
  updateCampaignSchema,
} from "../../validation/campaign.js"

const r = Router()

r.get("/", verifyToken, authorize("campaign", "read"), validate(listCampaignsQuerySchema, "query"), listCampaigns)
r.get("/:id", verifyToken, authorize("campaign", "read"), getCampaign)
r.post("/", verifyToken, authorize("campaign", "create"), validate(createCampaignSchema), createCampaign)
r.patch("/:id", verifyToken, authorize("campaign", "edit"), validate(updateCampaignSchema), updateCampaign)
r.post(
  "/:id/schedule",
  verifyToken,
  authorizeAny([
    ["campaign", "create"],
    ["campaign", "edit"],
  ]),
  validate(scheduleCampaignSchema),
  scheduleCampaign,
)
r.post("/:id/cancel", verifyToken, authorize("campaign", "cancel"), cancelCampaign)

export default r
