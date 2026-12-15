const express = require("express")
const router = express.Router()
const authMiddleware = require("../middleware/auth")
const c = require("../controllers/solutionController")

// Reading solutions/comments is public, same as the practice question page itself.
// Publishing, editing and commenting require login.
router.get("/questions/:questionId/solutions", c.list)
router.post("/questions/:questionId/solutions", authMiddleware, c.publish)

router.get("/solutions/:id", c.getOne)
router.patch("/solutions/:id", authMiddleware, c.update)
router.delete("/solutions/:id", authMiddleware, c.remove)

router.post("/solutions/:id/comments", authMiddleware, c.addComment)
router.patch("/solutions/comments/:commentId", authMiddleware, c.updateComment)
router.delete("/solutions/comments/:commentId", authMiddleware, c.removeComment)

module.exports = router
