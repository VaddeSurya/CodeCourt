const progressService = require("../services/progressService")

async function getSolved(req, res) {
  const solvedIds = await progressService.getSolvedQuestionIds(req.user.id)
  res.json({ solvedIds })
}

async function getHistory(req, res) {
  const submissions = await progressService.getSubmissionHistory(req.user.id, req.params.questionId)
  res.json(submissions)
}

async function getDetail(req, res) {
  const submission = await progressService.getSubmissionDetail(req.user.id, req.params.id)
  if (!submission) return res.status(404).json({ error: "not found" })
  res.json(submission)
}

async function getStats(req, res) {
  const stats = await progressService.getDashboardStats(req.user.id)
  res.json(stats)
}

async function getRecent(req, res) {
  const submissions = await progressService.getRecentSubmissions(req.user.id)
  res.json(submissions)
}

module.exports = { getSolved, getHistory, getDetail, getStats, getRecent }
