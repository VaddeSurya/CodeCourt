const executionService = require("../services/executionService")

async function runCustom(req, res) {
  const { code, language, input } = req.body
  if (!code || !language) return res.status(400).json({ error: "code and language required" })
  const result = await executionService.runCustomInput(code, language, input || "")
  res.json(result)
}

async function runExamples(req, res) {
  const { code, language } = req.body
  if (!code || !language) return res.status(400).json({ error: "code and language required" })
  const results = await executionService.runVisibleCases(req.params.questionId, code, language)
  if (!results) return res.status(404).json({ error: "no visible cases found" })
  res.json({ results })
}

async function submitCode(req, res) {
  const { code, language } = req.body
  if (!code || !language) return res.status(400).json({ error: "code and language required" })
  const assessmentId = req.body.assessmentId || null
  const result = await executionService.createSubmission(req.user.id, req.params.questionId, language, code, assessmentId)
  if (!result) return res.status(404).json({ error: "question not found or has no cases" })
  res.json(result)
}

async function getSubmission(req, res) {
  const result = await executionService.getSubmissionResult(req.params.id)
  if (!result) return res.status(404).json({ error: "not found" })
  res.json(result)
}

module.exports = { runCustom, runExamples, submitCode, getSubmission }
