const adminService = require("../services/adminService")

async function getStats(req, res) {
  try { res.json(await adminService.getStats()) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed to get stats" }) }
}

async function getUsers(req, res) {
  try { res.json(await adminService.getAllUsers()) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed to get users" }) }
}

async function getUserDetail(req, res) {
  try {
    const data = await adminService.getUserDetail(req.params.userId)
    if (!data) return res.status(404).json({ error: "user not found" })
    res.json(data)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function getOrgs(req, res) {
  try { res.json(await adminService.getAllOrgs()) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed to get orgs" }) }
}

async function getOrgDetail(req, res) {
  try {
    const data = await adminService.getOrgDetail(req.params.orgId)
    if (!data) return res.status(404).json({ error: "org not found" })
    res.json(data)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function getAssessments(req, res) {
  try { res.json(await adminService.getAllAssessments()) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function getAssessmentDetail(req, res) {
  try {
    const data = await adminService.getAssessmentDetail(req.params.assessmentId)
    if (!data) return res.status(404).json({ error: "assessment not found" })
    res.json(data)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function getSubmissions(req, res) {
  try { res.json(await adminService.getAllSubmissions()) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function getFailedSubmissions(req, res) {
  try { res.json(await adminService.getFailedSubmissions()) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function suspendUser(req, res) {
  try {
    const result = await adminService.suspendUser(req.user.id, req.params.userId)
    if (result.error) return res.status(400).json({ error: result.error })
    res.json({ message: "user suspended" })
  } catch (err) { res.status(500).json({ error: "Failed" }) }
}

async function activateUser(req, res) {
  try {
    const result = await adminService.activateUser(req.user.id, req.params.userId)
    if (result.error) return res.status(400).json({ error: result.error })
    res.json({ message: "user activated" })
  } catch (err) { res.status(500).json({ error: "Failed" }) }
}

async function suspendOrg(req, res) {
  try {
    const result = await adminService.suspendOrg(req.user.id, req.params.orgId)
    if (result.error) return res.status(400).json({ error: result.error })
    res.json({ message: "org suspended" })
  } catch (err) { res.status(500).json({ error: "Failed" }) }
}

async function activateOrg(req, res) {
  try {
    const result = await adminService.activateOrg(req.user.id, req.params.orgId)
    if (result.error) return res.status(400).json({ error: result.error })
    res.json({ message: "org activated" })
  } catch (err) { res.status(500).json({ error: "Failed" }) }
}

async function retrySubmission(req, res) {
  try {
    const result = await adminService.retrySubmission(req.user.id, req.params.submissionId)
    if (result.error) return res.status(400).json({ error: result.error })
    res.json({ message: "submission re-queued" })
  } catch (err) { res.status(500).json({ error: "Failed" }) }
}

async function getAuditLogs(req, res) {
  try { res.json(await adminService.getAuditLogs()) }
  catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function getPublicQuestions(req, res) {
  try {
    const { Question, TestCase } = require("../models")
    const questions = await Question.findAll({ where: { org_id: null }, order: [["created_at", "DESC"]] })
    const result = []
    for (const q of questions) {
      const tcCount = await TestCase.count({ where: { question_id: q.id } })
      result.push({ ...q.toJSON(), testCaseCount: tcCount })
    }
    res.json(result)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function createPublicQuestion(req, res) {
  try {
    const { Question, TestCase } = require("../models")
    const { title, statement, difficulty, tags, testCases } = req.body
    if (!title || !statement) return res.status(400).json({ error: "title and statement required" })
    if (!testCases || testCases.length < 2) return res.status(400).json({ error: "At least 2 test cases required" })
    if (!testCases.some(tc => !tc.hidden)) return res.status(400).json({ error: "At least 1 test case must be visible" })
    const question = await Question.create({
      title, statement, difficulty: difficulty || "easy",
      tags: tags || [], status: "published", org_id: null, author_id: req.user.id
    })
    if (testCases && testCases.length > 0) {
      for (let i = 0; i < testCases.length; i++) {
        const tc = testCases[i]
        await TestCase.create({
          question_id: question.id, position: i + 1,
          input: tc.input, expected_output: tc.expectedOutput, hidden: tc.hidden || false
        })
      }
    }
    await require("../services/adminService").logAction(req.user.id, "create_public_question", "question", question.id, { title })
    res.json(question)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed to create question" }) }
}

async function updatePublicQuestion(req, res) {
  try {
    const { Question, TestCase } = require("../models")
    const q = await Question.findByPk(req.params.questionId)
    if (!q) return res.status(404).json({ error: "not found" })
    const { title, statement, difficulty, tags, testCases } = req.body
    if (title) q.title = title
    if (statement) q.statement = statement
    if (difficulty) q.difficulty = difficulty
    if (tags) q.tags = tags
    await q.save()
    if (testCases) {
      const visible = testCases.filter(tc => !tc.hidden)
      if (visible.length < 1) return res.status(400).json({ error: "At least 1 test case must be visible" })
      if (testCases.length < 2) return res.status(400).json({ error: "At least 2 test cases required" })
      await TestCase.destroy({ where: { question_id: q.id } })
      for (let i = 0; i < testCases.length; i++) {
        const tc = testCases[i]
        await TestCase.create({ question_id: q.id, position: i + 1, input: tc.input, expected_output: tc.expectedOutput, hidden: tc.hidden || false })
      }
    }
    await require("../services/adminService").logAction(req.user.id, "update_public_question", "question", q.id, { title: q.title })
    res.json(q)
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed to update" }) }
}

async function getPublicQuestionDetail(req, res) {
  try {
    const { Question, TestCase } = require("../models")
    const q = await Question.findByPk(req.params.questionId)
    if (!q) return res.status(404).json({ error: "not found" })
    const testCases = await TestCase.findAll({ where: { question_id: q.id }, order: [["position", "ASC"]] })
    res.json({ ...q.toJSON(), testCases })
  } catch (err) { console.error(err); res.status(500).json({ error: "Failed" }) }
}

async function retirePublicQuestion(req, res) {
  try {
    const { Question } = require("../models")
    const q = await Question.findByPk(req.params.questionId)
    if (!q) return res.status(404).json({ error: "not found" })
    q.status = q.status === "retired" ? "published" : "retired"
    await q.save()
    res.json({ message: "status updated", status: q.status })
  } catch (err) { res.status(500).json({ error: "Failed" }) }
}

module.exports = { getStats, getUsers, getUserDetail, getOrgs, getOrgDetail, getAssessments, getAssessmentDetail, getSubmissions, getFailedSubmissions, suspendUser, activateUser, suspendOrg, activateOrg, retrySubmission, getAuditLogs, getPublicQuestions, createPublicQuestion, updatePublicQuestion, getPublicQuestionDetail, retirePublicQuestion }
