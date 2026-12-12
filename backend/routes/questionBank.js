const express = require("express")
const router = express.Router({ mergeParams: true })
const authMiddleware = require("../middleware/auth")
const questionBankController = require("../controllers/questionBankController")

router.use(authMiddleware)

router.post("/", questionBankController.create)
router.get("/", questionBankController.getAll)
router.get("/:questionId", questionBankController.getOne)
router.put("/:questionId", questionBankController.update)
router.patch("/:questionId/publish", questionBankController.publish)
router.patch("/:questionId/unpublish", questionBankController.unpublish)
router.delete("/:questionId", questionBankController.remove)

module.exports = router
