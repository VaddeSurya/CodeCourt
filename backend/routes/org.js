const express = require("express")
const router = express.Router()
const authMiddleware = require("../middleware/auth")
const orgController = require("../controllers/orgController")

router.use(authMiddleware)

router.post("/", orgController.create)
router.get("/", orgController.getMyOrgs)
router.get("/:orgId", orgController.getOrg)
router.get("/:orgId/members", orgController.getMembers)
router.post("/:orgId/invite", orgController.invite)
router.delete("/:orgId/members/:userId", orgController.remove)
router.patch("/:orgId/members/:userId/role", orgController.updateRole)

module.exports = router
