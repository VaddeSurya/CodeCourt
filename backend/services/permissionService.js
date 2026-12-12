const { AssessmentPermission, Assessment, Membership } = require("../models")

async function canEditAssessment(assessmentId, userId, orgId) {
  const membership = await Membership.findOne({ where: { org_id: orgId, user_id: userId, status: "active" } })
  if (!membership) return false
  if (membership.role === "owner") return true
  if (membership.role !== "author") return false

  const assessment = await Assessment.findByPk(assessmentId)
  if (!assessment) return false

  // Creator always can edit their own assessment
  if (assessment.created_by === userId) return true

  // "creator" = only the person who created it
  if (assessment.edit_access === "creator") return false

  // "all" = all authors in the org
  if (assessment.edit_access === "all") return true

  // "specific" = check permission table
  if (assessment.edit_access === "specific") {
    const perm = await AssessmentPermission.findOne({ where: { assessment_id: assessmentId, user_id: userId, permission: "edit" } })
    return !!perm
  }

  return false
}

async function canViewResults(assessmentId, userId, orgId) {
  const membership = await Membership.findOne({ where: { org_id: orgId, user_id: userId, status: "active" } })
  if (!membership) return false
  if (membership.role === "owner") return true

  const assessment = await Assessment.findByPk(assessmentId)
  if (!assessment) return false

  // Creator always can view
  if (assessment.created_by === userId) return true

  // "all" = everyone in org can view
  if (assessment.view_access === "all") return true

  // "creator" = only creator
  if (assessment.view_access === "creator") return false

  // "specific" = check permission table
  if (assessment.view_access === "specific") {
    const perm = await AssessmentPermission.findOne({ where: { assessment_id: assessmentId, user_id: userId, permission: "view" } })
    return !!perm
  }

  return false
}

async function setEditors(assessmentId, userIds) {
  await AssessmentPermission.destroy({ where: { assessment_id: assessmentId, permission: "edit" } })
  if (!userIds || userIds.length === 0) return
  const rows = userIds.map(uid => ({ assessment_id: assessmentId, user_id: uid, permission: "edit" }))
  await AssessmentPermission.bulkCreate(rows, { ignoreDuplicates: true })
}

async function getEditors(assessmentId) {
  return (await AssessmentPermission.findAll({ where: { assessment_id: assessmentId, permission: "edit" } })).map(p => p.user_id)
}

async function setViewers(assessmentId, userIds) {
  await AssessmentPermission.destroy({ where: { assessment_id: assessmentId, permission: "view" } })
  if (!userIds || userIds.length === 0) return
  const rows = userIds.map(uid => ({ assessment_id: assessmentId, user_id: uid, permission: "view" }))
  await AssessmentPermission.bulkCreate(rows, { ignoreDuplicates: true })
}

async function getViewers(assessmentId) {
  return (await AssessmentPermission.findAll({ where: { assessment_id: assessmentId, permission: "view" } })).map(p => p.user_id)
}

module.exports = { canEditAssessment, canViewResults, setEditors, getEditors, setViewers, getViewers }
