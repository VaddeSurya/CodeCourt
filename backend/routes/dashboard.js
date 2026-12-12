const express = require("express")
const router = express.Router()
const authMiddleware = require("../middleware/auth")
const progressController = require("../controllers/progressController")

router.use(authMiddleware)

router.get("/stats", progressController.getStats)
router.get("/recent-submissions", progressController.getRecent)

module.exports = router
