const express = require("express")
const router = express.Router()
const authMiddleware = require("../middleware/auth")
const draftController = require("../controllers/draftController")

router.use(authMiddleware)
router.post("/", draftController.save)
router.get("/", draftController.get)
router.get("/all", draftController.getAll)

module.exports = router
