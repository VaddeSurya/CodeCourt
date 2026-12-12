const { Question, TestCase } = require("../models")

async function getAllPublished() {
  return Question.findAll({
    where: { status: "published", org_id: null },
    attributes: ["id", "title", "difficulty", "tags"],
    order: [["created_at", "ASC"]],
  })
}

async function getById(questionId) {
  const question = await Question.findByPk(questionId, {
    attributes: ["id", "title", "statement", "difficulty", "tags"],
  })
  if (!question) return null
  const visibleCases = await TestCase.findAll({
    where: { question_id: questionId, hidden: false },
    attributes: ["position", "input", "expected_output"],
    order: [["position", "ASC"]],
  })
  return { ...question.toJSON(), visibleCases }
}




module.exports = {  getAllPublished, getById }
