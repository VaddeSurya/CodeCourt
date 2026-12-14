const { notifyUser } = require("../socket")
const emailService = require("../services/emailService")
const assessmentService = require("../services/assessmentService")
const assessmentResultsService = require("../services/assessmentResultsService")
const orgService = require("../services/orgService")
const { canEditAssessment, canViewResults } = require("../services/permissionService")

async function checkOrgRole(orgId, userId, roles) {
  const membership = await orgService.getMembership(orgId, userId)
  if (!membership) return { allowed: false, error: "you are not a member" }
  if (roles && !roles.includes(membership.role)) return { allowed: false, error: "insufficient permissions" }
  return { allowed: true }
}

async function create(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const { title, description, durationMinutes, windowStart, windowEnd, scheduleMode, clipboardRestricted, tabSwitchDetection, editAccess, viewAccess } = req.body
  if (!title) return res.status(400).json({ error: "title is required" })
  const assessment = await assessmentService.createAssessment(req.params.orgId, req.user.id, { title, description, durationMinutes, windowStart, windowEnd, scheduleMode, clipboardRestricted, tabSwitchDetection, editAccess, viewAccess })
  if (assessment && assessment.error) return res.status(400).json({ error: assessment.error })
  res.json(assessment)
}

async function getAll(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  res.json(await assessmentService.getOrgAssessments(req.params.orgId))
}

async function getOne(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const assessment = await assessmentService.getAssessmentDetail(req.params.assessmentId, req.params.orgId)
  if (!assessment) return res.status(404).json({ error: "assessment not found" })
  res.json(assessment)
}

async function update(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canEdit) return res.status(403).json({ error: "you don't have permission to edit this assessment" })
  const assessment = await assessmentService.updateAssessment(req.params.assessmentId, req.params.orgId, req.body)
  if (!assessment) return res.status(404).json({ error: "assessment not found" })
  if (assessment.error) return res.status(400).json({ error: assessment.error })
  res.json(assessment)
}

async function publish(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canEdit) return res.status(403).json({ error: "you don't have permission to edit this assessment" })
  const result = await assessmentService.publishAssessment(req.params.assessmentId, req.params.orgId)
  if (!result) return res.status(404).json({ error: "assessment not found" })
  if (result.error) return res.status(400).json({ error: result.error })
  const { Invitation, User, Assessment } = require("../models")
  const assess = await Assessment.findByPk(req.params.assessmentId)
  const invites = await Invitation.findAll({ where: { assessment_id: req.params.assessmentId } })
  for (const inv of invites) {
    const u = await User.findOne({ where: { email: inv.email } })
    emailService.sendAssessmentInvite(inv.email, assess?.title, assess?.Organisation?.name || "an organisation").catch(() => {})
    if (u) notifyUser(u.id, "invitation", { assessmentTitle: assess?.title, assessmentId: req.params.assessmentId })
  }
  res.json({ message: "assessment published" })
}

async function close(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const result = await assessmentService.closeAssessment(req.params.assessmentId, req.params.orgId)
  if (!result) return res.status(404).json({ error: "assessment not found" })
  const { Invitation, User, Assessment } = require("../models")
  const invitesClose = await Invitation.findAll({ where: { assessment_id: req.params.assessmentId } })
  const assessClose = await Assessment.findByPk(req.params.assessmentId)
  for (const inv of invitesClose) {
    const u = await User.findOne({ where: { email: inv.email } })
    if (u) {
      notifyUser(u.id, "assessment-status", { title: assessClose?.title, status: "closed", assessmentId: req.params.assessmentId })
      emailService.sendAssessmentClosed(inv.email, assessClose?.title).catch(() => {})
    }
  }
  res.json({ message: "assessment closed" })
}

async function addQuestion(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canEdit) return res.status(403).json({ error: "you don't have permission to edit this assessment" })
  const { questionId, marks } = req.body
  if (!questionId) return res.status(400).json({ error: "questionId is required" })
  const result = await assessmentService.addQuestion(req.params.assessmentId, req.params.orgId, questionId, marks)
  if (result.error) return res.status(400).json({ error: result.error })
  // If assessment is published, notify candidates about new question
  const { Assessment, Invitation, User } = require("../models")
  const assessment = await Assessment.findByPk(req.params.assessmentId)
  if (assessment && assessment.status === "published") {
    const invites = await Invitation.findAll({ where: { assessment_id: req.params.assessmentId } })
    for (const inv of invites) {
      const u = await User.findOne({ where: { email: inv.email } })
      if (u) notifyUser(u.id, "question-added", { assessmentId: req.params.assessmentId, assessmentTitle: assessment.title })
    }
  }
  res.json(result)
}

async function removeQuestion(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canEdit) return res.status(403).json({ error: "you don't have permission to edit this assessment" })
  const result = await assessmentService.removeQuestion(req.params.assessmentId, req.params.questionId)
  if (result.error) return res.status(400).json({ error: result.error })
  res.json({ message: "question removed" })
}

async function invite(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canEdit) return res.status(403).json({ error: "you don't have permission to edit this assessment" })
  const { emails } = req.body
  if (!emails || !Array.isArray(emails) || emails.length === 0) return res.status(400).json({ error: "emails array is required" })
  res.json(await assessmentService.inviteCandidatesBulk(req.params.assessmentId, emails))
}

async function removeInvitation(req, res) {
  try {
    const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
    if (!check.allowed) return res.status(403).json({ error: check.error })
    const { Invitation } = require("../models")
    const inv = await Invitation.findOne({ where: { id: req.params.invitationId, assessment_id: req.params.assessmentId } })
    if (!inv) return res.status(404).json({ error: "invitation not found" })
    await inv.destroy()
    res.json({ message: "invitation removed" })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to remove invitation" })
  }
}

async function getResults(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canView = await canViewResults(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canView) return res.status(403).json({ error: "you don't have permission to view results" })
  const results = await assessmentResultsService.getAssessmentResults(req.params.assessmentId, req.params.orgId)
  if (!results) return res.status(404).json({ error: "assessment not found" })
  res.json(results)
}

async function getMyInvitations(req, res) {
  res.json(await assessmentService.getMyInvitations(req.user.id, req.user.email))
}

async function startAttempt(req, res) {
  try {
    const result = await assessmentService.startAttempt(req.params.assessmentId, req.user.id, req.user.email)
    if (result.error) return res.status(400).json({ error: result.error })
    if (result.existing) return res.json({ message: "already started", attempt: result.attempt, questions: result.questions, assessment: result.assessment })
    res.json({ attempt: result.attempt, questions: result.questions, assessment: result.assessment })
  } catch (err) {
    console.error("startAttempt error:", err.message)
    res.status(500).json({ error: "failed to start assessment" })
  }
}

async function getAttemptStatus(req, res) {
  const attempt = await assessmentService.getAttempt(req.params.assessmentId, req.user.id)
  if (!attempt) return res.status(404).json({ error: "no attempt found" })
  const questions = await assessmentService.getAssessmentQuestions(req.params.assessmentId)
  res.json({ attempt, questions })
}

async function finishAttempt(req, res) {
  const attempt = await assessmentService.finishAttempt(req.params.assessmentId, req.user.id)
  if (!attempt) return res.status(404).json({ error: "no attempt found" })
  const { Assessment: Assess } = require("../models")
  const finishedAssess = await Assess.findByPk(req.params.assessmentId)
  if (finishedAssess) emailService.sendResultsReady(req.user.email, finishedAssess.title).catch(() => {})
  res.json({ message: "attempt finished", attempt })
}

async function updateQuestionMarks(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canEdit) return res.status(403).json({ error: "you don't have permission to edit this assessment" })
  const { marks } = req.body
  if (!marks || marks < 1) return res.status(400).json({ error: "marks must be at least 1" })
  const result = await assessmentService.updateQuestionMarks(req.params.assessmentId, req.params.questionId, marks)
  if (result.error) return res.status(400).json({ error: result.error })
  res.json({ message: "marks updated" })
}

async function getMyAttempts(req, res) {
  try { res.json(await assessmentResultsService.getMyAttempts(req.user.id)) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed to load attempts" }) }
}

async function getMyAssessmentResults(req, res) {
  try {
    const results = await assessmentResultsService.getMyAssessmentResults(req.user.id, req.params.assessmentId)
    if (!results) return res.status(404).json({ error: "Attempt not found" })
    res.json(results)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed to load results" }) }
}

async function getCandidateResults(req, res) {
  try {
    const results = await assessmentResultsService.getCandidateResults(req.params.assessmentId, req.params.userId, req.params.orgId)
    if (!results) return res.status(404).json({ error: "Results not found" })
    res.json(results)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed to load candidate results" }) }
}

async function getAssessmentInfo(req, res) {
  try {
    const result = await assessmentResultsService.getAssessmentInfoForCandidate(req.params.assessmentId, req.user.id, req.user.email)
    if (!result) return res.status(404).json({ error: "Assessment not found" })
    if (result.error) return res.status(400).json({ error: result.error })
    res.json(result)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed to get assessment info" }) }
}

async function setAssessmentEditors(req, res) {
  try {
    const { setEditors, setViewers } = require("../services/permissionService")
    const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
    if (!canEdit) return res.status(403).json({ error: "no permission" })
    const { editors: editorIds, viewers: viewerIds } = req.body
    await setEditors(req.params.assessmentId, editorIds || req.body.userIds || [])
    if (viewerIds) await setViewers(req.params.assessmentId, viewerIds)
    res.json({ success: true })
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed to set editors" }) }
}

async function getAssessmentEditors(req, res) {
  try {
    const { getEditors, getViewers } = require("../services/permissionService")
    res.json({ editors: await getEditors(req.params.assessmentId), viewers: await getViewers(req.params.assessmentId) })
  } catch (err) { res.status(500).json({ error: "Failed to get editors" }) }
}

async function releaseResults(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const canEdit = await canEditAssessment(req.params.assessmentId, req.user.id, req.params.orgId)
  if (!canEdit) return res.status(403).json({ error: "you don't have edit permission for this assessment" })
  const { Assessment } = require("../models")
  const assessment = await Assessment.findOne({ where: { id: req.params.assessmentId, org_id: req.params.orgId } })
  if (!assessment) return res.status(404).json({ error: "assessment not found" })
  await assessment.update({ results_released: true })
  // Notify all candidates that results are released
  const { Invitation, User } = require("../models")
  const invites = await Invitation.findAll({ where: { assessment_id: req.params.assessmentId } })
  for (const inv of invites) {
    const u = await User.findOne({ where: { email: inv.email } })
    if (u) {
      notifyUser(u.id, "results-released", { assessmentTitle: assessment.title, assessmentId: assessment.id })
      emailService.sendResultsReady(inv.email, assessment.title).catch(() => {})
    }
  }
  res.json({ results_released: true })
}

async function previewAssessment(req, res) {
  const check = await checkOrgRole(req.params.orgId, req.user.id, ["owner", "author"])
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const { Assessment, AssessmentQuestion, Question } = require("../models")
  const assessment = await Assessment.findByPk(req.params.assessmentId)
  if (!assessment) return res.status(404).json({ error: "assessment not found" })
  const questions = await AssessmentQuestion.findAll({
    where: { assessment_id: req.params.assessmentId },
    include: [{ model: Question, attributes: ["id", "title", "statement", "difficulty", "starter_code"] }],
    order: [["position", "ASC"]]
  })
  res.json({
    assessment: {
      id: assessment.id, title: assessment.title, description: assessment.description,
      durationMinutes: assessment.duration_minutes, scheduleMode: assessment.schedule_mode,
      windowStart: assessment.window_start,
      windowEnd: assessment.window_end, clipboardRestricted: assessment.clipboard_restricted,
      tabSwitchDetection: assessment.tab_switch_detection,
    },
    questionCount: questions.length,
    totalMarks: questions.reduce((sum, q) => sum + q.marks, 0),
    languages: ["python", "javascript", "cpp", "java"],
    questions: questions.map(q => ({
      id: q.Question.id, title: q.Question.title, statement: q.Question.statement,
      difficulty: q.Question.difficulty, marks: q.marks, position: q.position,
      starterCode: q.Question.starter_code || {}
    })),
    isPreview: true
  })
}

async function addIntegrityNote(req, res) {
  try {
    const { IntegrityEvent } = require("../models")
    const event = await IntegrityEvent.findByPk(req.params.eventId)
    if (!event) return res.status(404).json({ error: "event not found" })
    await event.update({ review_notes: req.body.notes })
    res.json({ message: "note saved" })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to save note" })
  }
}


module.exports = {
  create, getAll, getOne, update, publish, close,
  addQuestion, removeQuestion, invite, removeInvitation,
  getResults, getMyInvitations, startAttempt, getAttemptStatus, finishAttempt,
  updateQuestionMarks, getMyAttempts, getMyAssessmentResults,
  getCandidateResults, getAssessmentInfo,
  setAssessmentEditors, getAssessmentEditors,
  releaseResults, previewAssessment, addIntegrityNote
}
