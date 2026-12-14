const { notifyUser, notifyAssessment } = require("../socket")
const { Assessment, AssessmentQuestion, Invitation, Attempt, Question, User, Submission, CaseResult, TestCase, Organisation } = require("../models")

// Validates the EFFECTIVE (final, already-merged) timing fields an assessment would be
// saved with - called from both createAssessment and updateAssessment, after each has
// worked out what the final scheduleMode/windowStart/windowEnd/durationMinutes would be
// (so a partial edit that only changes one field is still checked against the other
// field's current, unchanged value, not against "undefined").
// Returns an error string, or null if everything is valid.
function validateTiming({ scheduleMode, windowStart, windowEnd, durationMinutes }) {
  const start = windowStart ? new Date(windowStart) : null
  const end = windowEnd ? new Date(windowEnd) : null
  if (windowStart && isNaN(start.getTime())) return "start time is not a valid date"
  if (windowEnd && isNaN(end.getTime())) return "end time is not a valid date"

  if (scheduleMode === "fixed") {
    // Fixed Window has no meaning without both ends - window_end is what every
    // student's exam clock is tied to (see startAttempt()), so leaving it out would
    // silently fall back to treating the attempt like Flexible mode instead.
    if (!start) return "Fixed Window requires a start time"
    if (!end) return "Fixed Window requires an end time"
  }

  if (start && end && end.getTime() <= start.getTime()) {
    return "end time must be after start time"
  }

  if (durationMinutes !== undefined && durationMinutes !== null) {
    const d = Number(durationMinutes)
    if (!Number.isFinite(d) || d <= 0) return "duration must be a positive number of minutes"
  }

  return null
}

async function createAssessment(orgId, createdBy, data) {
  const effective = {
    scheduleMode: data.scheduleMode || "flexible",
    windowStart: data.windowStart || null,
    windowEnd: data.windowEnd || null,
    durationMinutes: data.durationMinutes || 60,
  }
  const timingError = validateTiming(effective)
  if (timingError) return { error: timingError }

  return Assessment.create({
    org_id: orgId, title: data.title, description: data.description || null,
    duration_minutes: effective.durationMinutes,
    window_start: effective.windowStart, window_end: effective.windowEnd,
    schedule_mode: effective.scheduleMode,
    clipboard_restricted: data.clipboardRestricted || false,
    tab_switch_detection: data.tabSwitchDetection || false,
    edit_access: data.editAccess || "all",
    view_access: data.viewAccess || "all",
    status: "draft", created_by: createdBy,
  })
}

async function getOrgAssessments(orgId) {
  return Assessment.findAll({
    where: { org_id: orgId },
    attributes: ["id", "title", "status", "duration_minutes", "schedule_mode", "window_start", "window_end", "created_at"],
    order: [["created_at", "DESC"]],
  })
}

async function getAssessmentDetail(assessmentId, orgId) {
  const assessment = await Assessment.findOne({ where: { id: assessmentId, org_id: orgId } })
  if (!assessment) return null
  const questions = await AssessmentQuestion.findAll({
    where: { assessment_id: assessmentId },
    include: [{ model: Question, attributes: ["id", "title", "difficulty", "tags"] }],
    order: [["position", "ASC"]],
  })
  const invitations = await Invitation.findAll({
    where: { assessment_id: assessmentId },
    attributes: ["id", "email", "status", "sent_at"],
    order: [["sent_at", "DESC"]],
  })
  const attemptCount = await Attempt.count({ where: { assessment_id: assessmentId } })
  return { ...assessment.toJSON(), questions, invitations, attemptCount }
}

async function updateAssessment(assessmentId, orgId, data) {
  const assessment = await Assessment.findOne({ where: { id: assessmentId, org_id: orgId } })
  if (!assessment) return null

  const effective = {
    scheduleMode: data.scheduleMode !== undefined ? data.scheduleMode : assessment.schedule_mode,
    windowStart: data.windowStart !== undefined ? data.windowStart : assessment.window_start,
    windowEnd: data.windowEnd !== undefined ? data.windowEnd : assessment.window_end,
    durationMinutes: data.durationMinutes || assessment.duration_minutes,
  }
  const timingError = validateTiming(effective)
  if (timingError) return { error: timingError }

  await assessment.update({
    title: data.title || assessment.title,
    description: data.description !== undefined ? data.description : assessment.description,
    duration_minutes: effective.durationMinutes,
    window_start: effective.windowStart,
    window_end: effective.windowEnd,
    schedule_mode: effective.scheduleMode,
    clipboard_restricted: data.clipboardRestricted !== undefined ? data.clipboardRestricted : assessment.clipboard_restricted,
    tab_switch_detection: data.tabSwitchDetection !== undefined ? data.tabSwitchDetection : assessment.tab_switch_detection,
    edit_access: data.editAccess !== undefined ? data.editAccess : assessment.edit_access,
    view_access: data.viewAccess !== undefined ? data.viewAccess : assessment.view_access,
  })
  return assessment
}

async function publishAssessment(assessmentId, orgId) {
  const assessment = await Assessment.findOne({ where: { id: assessmentId, org_id: orgId } })
  if (!assessment) return null
  const qCount = await AssessmentQuestion.count({ where: { assessment_id: assessmentId } })
  if (qCount === 0) return { error: "add at least one question before publishing" }
  await assessment.update({ status: "published" })
  return assessment
}

async function closeAssessment(assessmentId, orgId) {
  const assessment = await Assessment.findOne({ where: { id: assessmentId, org_id: orgId } })
  if (!assessment) return null
  await assessment.update({ status: "closed" })
  return assessment
}

async function addQuestion(assessmentId, orgId, questionId, marks) {
  const assessment = await Assessment.findOne({ where: { id: assessmentId, org_id: orgId } })
  if (!assessment) return { error: "assessment not found" }
  const question = await Question.findOne({ where: { id: questionId, org_id: orgId } })
  if (!question) return { error: "question not found in this org" }
  const existing = await AssessmentQuestion.findOne({ where: { assessment_id: assessmentId, question_id: questionId } })
  if (existing) return { error: "question already added" }
  const maxPos = await AssessmentQuestion.max("position", { where: { assessment_id: assessmentId } })
  return AssessmentQuestion.create({ assessment_id: assessmentId, question_id: questionId, position: (maxPos || 0) + 1, marks: marks || 10 })
}

async function removeQuestion(assessmentId, questionId) {
  const aq = await AssessmentQuestion.findOne({ where: { assessment_id: assessmentId, question_id: questionId } })
  if (!aq) return { error: "question not in this assessment" }
  await aq.destroy()
  return { success: true }
}

async function inviteCandidate(assessmentId, email) {
  const existing = await Invitation.findOne({ where: { assessment_id: assessmentId, email } })
  if (existing) return { error: "already invited" }
  const user = await User.findOne({ where: { email } })
  return Invitation.create({ assessment_id: assessmentId, email, user_id: user ? user.id : null, status: "pending" })
}

async function inviteCandidatesBulk(assessmentId, emails) {
  const results = []
  for (const email of emails) {
    const result = await inviteCandidate(assessmentId, email.trim().toLowerCase())
    results.push({ email, success: !result.error, error: result.error || null })
  }
  return results
}

async function getMyInvitations(userId, email) {
  const invitations = await Invitation.findAll({
    where: { email, status: ["pending", "started"] },
    include: [{ model: Assessment, attributes: ["id", "title", "duration_minutes", "schedule_mode", "window_start", "window_end", "status"] }],
  })
  // For already-started invitations, attach this student's own attempt (started_at/ends_at),
  // frozen at the moment they started - so the list can show the duration actually honored
  // for them instead of the assessment's current (possibly since-edited) duration_minutes.
  const startedIds = invitations.filter(inv => inv.status === "started").map(inv => inv.Assessment.id)
  const attempts = startedIds.length
    ? await Attempt.findAll({ where: { assessment_id: startedIds, user_id: userId }, attributes: ["assessment_id", "started_at", "ends_at"] })
    : []
  const attemptByAssessmentId = Object.fromEntries(attempts.map(a => [a.assessment_id, a]))
  return invitations.map(inv => {
    const plain = inv.toJSON()
    const attempt = attemptByAssessmentId[plain.Assessment.id]
    if (attempt) {
      plain.myAttempt = { startedAt: attempt.started_at, endsAt: attempt.ends_at }
    }
    return plain
  })
}

async function startAttempt(assessmentId, userId, email) {
  const invitation = await Invitation.findOne({ where: { assessment_id: assessmentId, email } })
  if (!invitation) return { error: "you are not invited to this assessment" }
  const assessment = await Assessment.findByPk(assessmentId)
  if (!assessment) return { error: "assessment is not available" }
  const now = new Date()
  const existing = await Attempt.findOne({ where: { assessment_id: assessmentId, user_id: userId } })
  if (existing) {
    const questions = await getAssessmentQuestions(assessmentId)
    return { existing: true, attempt: existing, questions, assessment: { title: assessment.title, durationMinutes: assessment.duration_minutes, windowEnd: assessment.window_end, scheduleMode: assessment.schedule_mode, clipboard_restricted: assessment.clipboard_restricted, tab_switch_detection: assessment.tab_switch_detection } }
  }
  // Status and window gating only block a brand-new attempt, never someone already in progress -
  // an owner closing the assessment or window_end passing must not kick out a student mid-exam.
  if (assessment.status !== "published") return { error: "assessment is not available" }
  if (assessment.window_start && now < new Date(assessment.window_start)) return { error: "assessment has not started yet" }
  if (assessment.window_end && now > new Date(assessment.window_end)) return { error: "assessment window has ended" }
  let endsAt
  if (assessment.schedule_mode === "fixed" && assessment.window_end) {
    // Fixed mode: everyone's exam ends at the exact same clock time, no matter when they start
    endsAt = new Date(assessment.window_end)
  } else {
    // Flexible mode: student gets the FULL duration once they start.
    // window_end only controls the last moment a NEW attempt can be started (checked earlier in this function).
    // It does NOT cut the exam short for someone already in progress.
    endsAt = new Date(now.getTime() + assessment.duration_minutes * 60 * 1000)
  }
  const attempt = await Attempt.create({ assessment_id: assessmentId, user_id: userId, ends_at: endsAt })
  await invitation.update({ status: "started", user_id: userId })
  const questions = await getAssessmentQuestions(assessmentId)
  return { attempt, questions, assessment: { title: assessment.title, durationMinutes: assessment.duration_minutes, windowEnd: assessment.window_end, scheduleMode: assessment.schedule_mode, clipboard_restricted: assessment.clipboard_restricted, tab_switch_detection: assessment.tab_switch_detection } }
}

async function getAttempt(assessmentId, userId) {
  return Attempt.findOne({ where: { assessment_id: assessmentId, user_id: userId } })
}

async function finishAttempt(assessmentId, userId) {
  const attempt = await Attempt.findOne({ where: { assessment_id: assessmentId, user_id: userId } })
  if (!attempt) return null
  if (attempt.status === "finished") return attempt
  await attempt.update({ status: "finished", finished_at: new Date() })
  return attempt
}

async function getAssessmentQuestions(assessmentId) {
  return AssessmentQuestion.findAll({
    where: { assessment_id: assessmentId },
    include: [{ model: Question, attributes: ["id", "title", "statement", "difficulty", "tags", "starter_code"] }],
    order: [["position", "ASC"]],
  })
}

async function updateQuestionMarks(assessmentId, questionId, marks) {
  const aq = await AssessmentQuestion.findOne({ where: { assessment_id: assessmentId, question_id: questionId } })
  if (!aq) return { error: "question not in this assessment" }
  await aq.update({ marks })
  return aq
}

module.exports = { createAssessment, getOrgAssessments, getAssessmentDetail, updateAssessment, publishAssessment, closeAssessment, addQuestion, removeQuestion, inviteCandidate, inviteCandidatesBulk, getMyInvitations, startAttempt, getAttempt, finishAttempt, getAssessmentQuestions, updateQuestionMarks }
