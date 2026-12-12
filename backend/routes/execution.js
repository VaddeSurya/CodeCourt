const express = require("express")
const router = express.Router()
const authMiddleware = require("../middleware/auth")
const executionController = require("../controllers/executionController")

router.use(authMiddleware)

router.post("/run", executionController.runCustom)
router.post("/run-examples/:questionId", executionController.runExamples)
router.post("/submit/:questionId", executionController.submitCode)
router.get("/submission/:id", executionController.getSubmission)

module.exports = router
