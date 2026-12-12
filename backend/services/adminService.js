const { User, Organisation, Membership, Question, Submission, AuditLog, Assessment, Attempt, Invitation, CaseResult, TestCase } = require("../models")

async function getStats() {
  const totalUsers = await User.count()
  const totalOrgs = await Organisation.count()
  const totalQuestions = await Question.count()
  const totalSubmissions = await Submission.count()
  const totalAssessments = await Assessment.count()
  const failedSubmissions = await Submission.count({ where: { status: "error" } })
  const queuedSubmissions = await Submission.count({ where: { status: "queued" } })
  const totalAttempts = await Attempt.count()
  return { totalUsers, totalOrgs, totalQuestions, totalSubmissions, totalAssessments, failedSubmissions, queuedSubmissions, totalAttempts }
}

async function getAllUsers() {
  const users = await User.findAll({
    attributes: ["id", "name", "email", "is_admin", "status", "created_at"],
    order: [["created_at", "DESC"]]
  })
  const result = []
  for (const u of users) {
    const submissionCount = await Submission.count({ where: { user_id: u.id } })
    const attemptCount = await Attempt.count({ where: { user_id: u.id } })
    const orgCount = await Membership.count({ where: { user_id: u.id, status: "active" } })
    result.push({ ...u.toJSON(), submissionCount, attemptCount, orgCount })
  }
  return result
}

async function getUserDetail(userId) {
  const user = await User.findByPk(userId, { attributes: ["id", "name", "email", "is_admin", "status", "created_at"] })
  if (!user) return null
  const memberships = await Membership.findAll({
    where: { user_id: userId, status: "active" },
    include: [{ model: Organisation, attributes: ["id", "name"] }]
  })
  const submissions = await Submission.findAll({
    where: { user_id: userId },
    include: [{ model: Question, attributes: ["id", "title"] }],
    order: [["received_at", "DESC"]],
    limit: 50
  })
  const attempts = await Attempt.findAll({
    where: { user_id: userId },
    include: [{ model: Assessment, attributes: ["id", "title"] }],
    order: [["started_at", "DESC"]]
  })
  return { ...user.toJSON(), orgs: memberships.map(m => ({ ...m.Organisation.toJSON(), role: m.role })), submissions, attempts }
}

async function getAllOrgs() {
  const orgs = await Organisation.findAll({ order: [["created_at", "DESC"]] })
  const result = []
  for (const org of orgs) {
    const memberCount = await Membership.count({ where: { org_id: org.id, status: "active" } })
    const questionCount = await Question.count({ where: { org_id: org.id } })
    const assessmentCount = await Assessment.count({ where: { org_id: org.id } })
    result.push({ ...org.toJSON(), memberCount, questionCount, assessmentCount })
  }
  return result
}

async function getOrgDetail(orgId) {
  const org = await Organisation.findByPk(orgId)
  if (!org) return null
  const members = await Membership.findAll({
    where: { org_id: orgId, status: "active" },
    include: [{ model: User, attributes: ["id", "name", "email"] }]
  })
  const questions = await Question.findAll({ where: { org_id: orgId }, attributes: ["id", "title", "difficulty", "status"] })
  const assessments = await Assessment.findAll({
    where: { org_id: orgId },
    attributes: ["id", "title", "status", "duration_minutes", "window_start", "window_end", "created_at"]
  })
  return { ...org.toJSON(), members: members.map(m => ({ ...m.User.toJSON(), role: m.role })), questions, assessments }
}

async function getAllAssessments() {
  const assessments = await Assessment.findAll({
    include: [
      { model: Organisation, attributes: ["id", "name"] },
      { model: User, as: "Creator", attributes: ["id", "name", "email"] }
    ],
    order: [["created_at", "DESC"]]
  })
  const result = []
  for (const a of assessments) {
    const candidateCount = await Invitation.count({ where: { assessment_id: a.id } })
    const attemptCount = await Attempt.count({ where: { assessment_id: a.id } })
    result.push({ ...a.toJSON(), candidateCount, attemptCount })
  }
  return result
}

async function getAssessmentDetail(assessmentId) {
  const assessment = await Assessment.findByPk(assessmentId, {
    include: [
      { model: Organisation, attributes: ["id", "name"] },
      { model: User, as: "Creator", attributes: ["id", "name", "email"] }
    ]
  })
  if (!assessment) return null
  const invitations = await Invitation.findAll({ where: { assessment_id: assessmentId } })
  const attempts = await Attempt.findAll({
    where: { assessment_id: assessmentId },
    include: [{ model: User, attributes: ["id", "name", "email"] }]
  })
  const questions = await require("../models").AssessmentQuestion.findAll({
    where: { assessment_id: assessmentId },
    include: [{ model: Question, attributes: ["id", "title", "difficulty"] }]
  })
  // Get scores for each attempt
  const results = []
  for (const att of attempts) {
    const subs = await Submission.findAll({ where: { user_id: att.user_id, assessment_id: assessmentId } })
    let totalScore = 0
    for (const q of questions) {
      const best = subs.filter(s => s.question_id === q.question_id).sort((a, b) => (b.score_fraction || 0) - (a.score_fraction || 0))[0]
      if (best) totalScore += (best.score_fraction || 0) * q.marks
    }
    results.push({
      user: att.User.toJSON(),
      status: att.status,
      startedAt: att.started_at,
      finishedAt: att.finished_at,
      totalScore: Math.round(totalScore * 100) / 100,
      submissionCount: subs.length
    })
  }
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0)
  return { ...assessment.toJSON(), invitations, questions, results, totalMarks }
}

async function getAllSubmissions(limit = 100) {
  return Submission.findAll({
    include: [
      { model: User, attributes: ["id", "name", "email"] },
      { model: Question, attributes: ["id", "title"] }
    ],
    order: [["received_at", "DESC"]],
    limit
  })
}

async function getFailedSubmissions() {
  return Submission.findAll({
    where: { status: "error" },
    include: [
      { model: User, attributes: ["id", "name", "email"] },
      { model: Question, attributes: ["id", "title"] }
    ],
    order: [["received_at", "DESC"]],
    limit: 50
  })
}

async function suspendUser(adminId, userId) {
  const user = await User.findByPk(userId)
  if (!user) return { error: "user not found" }
  if (user.is_admin) return { error: "cannot suspend an admin" }
  user.status = "suspended"
  await user.save()
  await logAction(adminId, "suspend_user", "user", userId, { email: user.email })
  return { success: true }
}

async function activateUser(adminId, userId) {
  const user = await User.findByPk(userId)
  if (!user) return { error: "user not found" }
  user.status = "active"
  await user.save()
  await logAction(adminId, "activate_user", "user", userId, { email: user.email })
  return { success: true }
}

async function suspendOrg(adminId, orgId) {
  const org = await Organisation.findByPk(orgId)
  if (!org) return { error: "org not found" }
  org.status = "suspended"
  await org.save()
  await logAction(adminId, "suspend_org", "organisation", orgId, { name: org.name })
  return { success: true }
}

async function activateOrg(adminId, orgId) {
  const org = await Organisation.findByPk(orgId)
  if (!org) return { error: "org not found" }
  org.status = "active"
  await org.save()
  await logAction(adminId, "activate_org", "organisation", orgId, { name: org.name })
  return { success: true }
}

async function retrySubmission(adminId, submissionId) {
  const sub = await Submission.findByPk(submissionId)
  if (!sub) return { error: "submission not found" }
  sub.status = "queued"
  await sub.save()
  await logAction(adminId, "retry_submission", "submission", submissionId, {})
  return { success: true }
}

async function getAuditLogs(limit = 50) {
  return AuditLog.findAll({
    order: [["created_at", "DESC"]],
    limit,
    include: [{ model: User, as: "Admin", attributes: ["name", "email"] }]
  })
}

async function logAction(adminId, action, targetType, targetId, details) {
  return AuditLog.create({ admin_id: adminId, action, target_type: targetType, target_id: targetId, details })
}

module.exports = { getStats, getAllUsers, getUserDetail, getAllOrgs, getOrgDetail, getAllAssessments, getAssessmentDetail, getAllSubmissions, getFailedSubmissions, suspendUser, activateUser, suspendOrg, activateOrg, retrySubmission, getAuditLogs, logAction }
