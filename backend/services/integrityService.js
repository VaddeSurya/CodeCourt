const { IntegrityEvent, Attempt } = require("../models")

async function logEvent(userId, assessmentId, eventType, questionIndex, questionTitle, details) {
  const attempt = await Attempt.findOne({ where: { user_id: userId, assessment_id: assessmentId } })
  if (!attempt) return null
  return IntegrityEvent.create({
    attempt_id: attempt.id, user_id: userId, assessment_id: assessmentId,
    event_type: eventType, question_index: questionIndex,
    question_title: questionTitle, details: details || null
  })
}

async function getEvents(assessmentId, userId) {
  const where = { assessment_id: assessmentId }
  if (userId) where.user_id = userId
  return IntegrityEvent.findAll({ where, order: [["created_at", "ASC"]] })
}

module.exports = { logEvent, getEvents }
