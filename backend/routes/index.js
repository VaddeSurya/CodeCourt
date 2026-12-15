const authRoutes = require("./auth")
const questionRoutes = require("./questions")
const executionRoutes = require("./execution")
const adminRoutes = require("./admin")
const progressRoutes = require("./progress")
const dashboardRoutes = require("./dashboard")
const orgRoutes = require("./org")
const questionBankRoutes = require("./questionBank")
const integrityRoutes = require("./integrity")
const draftRoutes = require("./draft")
const assessmentRoutes = require("./assessment")
const solutionRoutes = require("./solution")

function mountRoutes(app) {
  // Specific routes first
  app.use("/auth", authRoutes)
  app.use("/progress", progressRoutes)
  app.use("/dashboard", dashboardRoutes)
  app.use("/admin", adminRoutes)
  app.use("/integrity", integrityRoutes)
  app.use("/drafts", draftRoutes)
  app.use("/orgs", orgRoutes)
  app.use("/orgs/:orgId/questions", questionBankRoutes)
  app.use("/orgs/:orgId/assessments", assessmentRoutes)
  app.use("/assessments", assessmentRoutes)
  app.use("/", solutionRoutes)

  // Catch-all routes last
  app.use("/questions", questionRoutes)
  app.use("/question", questionRoutes)
  app.use("/", executionRoutes)
}

module.exports = mountRoutes
