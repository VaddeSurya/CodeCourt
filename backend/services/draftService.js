const { Draft } = require("../models")
const { Op } = require("sequelize")

function whereClause(userId, questionId, assessmentId, language) {
  const w = { user_id: userId, question_id: questionId, language }
  if (assessmentId) w.assessment_id = assessmentId
  else w.assessment_id = { [Op.is]: null }
  return w
}

async function saveDraft(userId, questionId, assessmentId, language, code) {
  const existing = await Draft.findOne({ where: whereClause(userId, questionId, assessmentId, language) })
  if (existing) {
    await existing.update({ code, saved_at: new Date() })
    return existing
  }
  return Draft.create({ user_id: userId, question_id: questionId, assessment_id: assessmentId || null, language, code })
}

async function getDraft(userId, questionId, assessmentId, language) {
  return Draft.findOne({ where: whereClause(userId, questionId, assessmentId, language) })
}

async function getAllDrafts(userId, assessmentId) {
  const w = { user_id: userId }
  if (assessmentId) w.assessment_id = assessmentId
  else w.assessment_id = { [Op.is]: null }
  return Draft.findAll({ where: w })
}

module.exports = { saveDraft, getDraft, getAllDrafts }

async function getUserDrafts(userId, assessmentId) {
  const { Draft } = require("../models")
  return Draft.findAll({
    where: { user_id: userId, assessment_id: assessmentId },
    order: [["saved_at", "DESC"]]
  })
}

module.exports.getUserDrafts = getUserDrafts
