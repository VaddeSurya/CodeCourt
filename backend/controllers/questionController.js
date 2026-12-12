const questionService = require("../services/questionService")

async function getAll(req, res) {
  const questions = await questionService.getAllPublished()
  res.json(questions)
}

async function getOne(req, res) {
  const question = await questionService.getById(req.params.id)
  if (!question) return res.status(404).json({ error: "not found" })
  res.json(question)
}

module.exports = { getAll, getOne }
