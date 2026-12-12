const { Question, TestCase } = require("../models")

async function createQuestion(orgId, authorId, data) {
  const question = await Question.create({
    title: data.title,
    statement: data.statement,
    difficulty: data.difficulty || "easy",
    tags: Array.isArray(data.tags) ? data.tags : (typeof data.tags === 'string' ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : []),
    status: "draft",
    org_id: orgId,
    author_id: authorId,
  })
  if (data.testCases && data.testCases.length > 0) {
    for (let i = 0; i < data.testCases.length; i++) {
      const tc = data.testCases[i]
      await TestCase.create({
        question_id: question.id,
        position: i + 1,
        input: tc.input,
        expected_output: tc.expectedOutput,
        hidden: tc.hidden || false,
      })
    }
  }
  return question
}

async function getOrgQuestions(orgId) {
  return Question.findAll({
    where: { org_id: orgId },
    attributes: ["id", "title", "difficulty", "status", "tags", "version", "created_at"],
    order: [["created_at", "DESC"]],
  })
}

async function getQuestionDetail(questionId, orgId) {
  const question = await Question.findOne({
    where: { id: questionId, org_id: orgId },
  })
  if (!question) return null
  const testCases = await TestCase.findAll({
    where: { question_id: questionId },
    order: [["position", "ASC"]],
  })
  return { ...question.toJSON(), testCases }
}

async function updateQuestion(questionId, orgId, data) {
  const question = await Question.findOne({ where: { id: questionId, org_id: orgId } })
  if (!question) return null
  await question.update({
    title: data.title || question.title,
    statement: data.statement || question.statement,
    difficulty: data.difficulty || question.difficulty,
    tags: data.tags || question.tags,
    version: question.version + 1,
  })
  if (data.testCases) {
    await TestCase.destroy({ where: { question_id: questionId } })
    for (let i = 0; i < data.testCases.length; i++) {
      const tc = data.testCases[i]
      await TestCase.create({
        question_id: questionId,
        position: i + 1,
        input: tc.input,
        expected_output: tc.expectedOutput,
        hidden: tc.hidden || false,
      })
    }
  }
  return question
}

async function publishQuestion(questionId, orgId) {
  const question = await Question.findOne({ where: { id: questionId, org_id: orgId } })
  if (!question) return null
  const caseCount = await TestCase.count({ where: { question_id: questionId } })
  if (caseCount === 0) return { error: "add at least one test case before publishing" }
  await question.update({ status: "published" })
  return question
}

async function unpublishQuestion(questionId, orgId) {
  const question = await Question.findOne({ where: { id: questionId, org_id: orgId } })
  if (!question) return null
  await question.update({ status: "draft" })
  return question
}

async function deleteQuestion(questionId, orgId) {
  const question = await Question.findOne({ where: { id: questionId, org_id: orgId } })
  if (!question) return null
  await TestCase.destroy({ where: { question_id: questionId } })
  await question.destroy()
  return { success: true }
}

module.exports = { createQuestion, getOrgQuestions, getQuestionDetail, updateQuestion, publishQuestion, unpublishQuestion, deleteQuestion }
