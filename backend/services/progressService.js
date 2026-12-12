const { Submission, Question } = require("../models")

async function getSolvedQuestionIds(userId) {
  const submissions = await Submission.findAll({
    where: { user_id: userId, verdict: "accepted" },
    attributes: ["question_id"],
    group: ["question_id"],
  })
  return submissions.map(s => s.question_id)
}

async function getSubmissionHistory(userId, questionId) {
  return Submission.findAll({
    where: { user_id: userId, question_id: questionId },
    attributes: ["id", "language", "status", "verdict", "passed_count", "total_count", "received_at"],
    order: [["received_at", "DESC"]],
    limit: 20,
  })
}

async function getSubmissionDetail(userId, submissionId) {
  const submission = await Submission.findOne({
    where: { id: submissionId, user_id: userId },
    attributes: ["id", "language", "code", "status", "verdict", "passed_count", "total_count", "received_at"],
  })
  return submission
}

async function getDashboardStats(userId) {
  const totalSolved = await Submission.count({
    where: { user_id: userId, verdict: "accepted" },
    distinct: true,
    col: "question_id",
  })
  const totalAttempted = await Submission.count({
    where: { user_id: userId },
    distinct: true,
    col: "question_id",
  })
  const totalSubmissions = await Submission.count({
    where: { user_id: userId },
  })
  return { totalSolved, totalAttempted, totalSubmissions }
}

async function getRecentSubmissions(userId) {
  return Submission.findAll({
    where: { user_id: userId },
    attributes: ["id", "question_id", "language", "status", "verdict", "passed_count", "total_count", "received_at"],
    include: [{ model: Question, attributes: ["title"] }],
    order: [["received_at", "DESC"]],
    limit: 30,
  })
}

module.exports = { getSolvedQuestionIds, getSubmissionHistory, getSubmissionDetail, getDashboardStats, getRecentSubmissions }
