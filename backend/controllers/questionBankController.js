const questionBankService = require("../services/questionBankService")
const orgService = require("../services/orgService")

async function checkAuthorRole(orgId, userId) {
  const membership = await orgService.getMembership(orgId, userId)
  if (!membership) return { allowed: false, error: "you are not a member" }
  if (!["owner", "author"].includes(membership.role)) return { allowed: false, error: "only owners and authors can manage questions" }
  return { allowed: true }
}

async function checkMemberRole(orgId, userId) {
  const membership = await orgService.getMembership(orgId, userId)
  if (!membership) return { allowed: false, error: "you are not a member" }
  return { allowed: true }
}

async function create(req, res) {
  const check = await checkAuthorRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const { title, statement, difficulty, tags, testCases } = req.body
  if (!title || !statement) return res.status(400).json({ error: "title and statement required" })
  const question = await questionBankService.createQuestion(req.params.orgId, req.user.id, { title, statement, difficulty, tags, testCases })
  res.json(question)
}

async function getAll(req, res) {
  const check = await checkMemberRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const questions = await questionBankService.getOrgQuestions(req.params.orgId)
  res.json(questions)
}

async function getOne(req, res) {
  const check = await checkMemberRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const question = await questionBankService.getQuestionDetail(req.params.questionId, req.params.orgId)
  if (!question) return res.status(404).json({ error: "question not found" })
  res.json(question)
}

async function update(req, res) {
  const check = await checkAuthorRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const question = await questionBankService.updateQuestion(req.params.questionId, req.params.orgId, req.body)
  if (!question) return res.status(404).json({ error: "question not found" })
  res.json(question)
}

async function publish(req, res) {
  const check = await checkAuthorRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const result = await questionBankService.publishQuestion(req.params.questionId, req.params.orgId)
  if (!result) return res.status(404).json({ error: "question not found" })
  if (result.error) return res.status(400).json({ error: result.error })
  res.json({ message: "question published" })
}

async function unpublish(req, res) {
  const check = await checkAuthorRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const result = await questionBankService.unpublishQuestion(req.params.questionId, req.params.orgId)
  if (!result) return res.status(404).json({ error: "question not found" })
  res.json({ message: "question unpublished" })
}

async function remove(req, res) {
  const check = await checkAuthorRole(req.params.orgId, req.user.id)
  if (!check.allowed) return res.status(403).json({ error: check.error })
  const result = await questionBankService.deleteQuestion(req.params.questionId, req.params.orgId)
  if (!result) return res.status(404).json({ error: "question not found" })
  res.json({ message: "question deleted" })
}

module.exports = { create, getAll, getOne, update, publish, unpublish, remove }
