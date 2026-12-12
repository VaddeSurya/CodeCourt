const express = require("express")
const router = express.Router()
const authMiddleware = require("../middleware/auth")
const progressController = require("../controllers/progressController")

router.use(authMiddleware)

router.get("/solved", progressController.getSolved)
router.get("/submissions/:questionId", progressController.getHistory)
router.get("/submission-detail/:id", progressController.getDetail)

module.exports = router
