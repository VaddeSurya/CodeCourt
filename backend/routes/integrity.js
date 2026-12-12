const express = require("express")
const router = express.Router()
const authMiddleware = require("../middleware/auth")
const integrityController = require("../controllers/integrityController")

router.use(authMiddleware)
router.post("/log", integrityController.log)
router.get("/:assessmentId/events/:userId", integrityController.getEvents)

module.exports = router
