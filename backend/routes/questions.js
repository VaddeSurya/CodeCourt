const express = require("express")
const router = express.Router()
const questionController = require("../controllers/questionController")

router.get("/", questionController.getAll)
router.get("/:id", questionController.getOne)

module.exports = router
