const solutionService = require("../services/solutionService")

async function list(req, res) {
  const solutions = await solutionService.listSolutions(req.params.questionId)
  if (solutions === null) return res.status(404).json({ error: "not found" })
  res.json(solutions)
}

async function getOne(req, res) {
  const solution = await solutionService.getSolution(req.params.id)
  if (!solution) return res.status(404).json({ error: "not found" })
  res.json(solution)
}

async function publish(req, res) {
  const { submissionId, title, body } = req.body
  if (!submissionId || !title) return res.status(400).json({ error: "submissionId and title are required" })
  const result = await solutionService.publishSolution(req.user.id, req.params.questionId, submissionId, title, body)
  if (result.error) return res.status(400).json({ error: result.error })
  res.json(result)
}

function mapOwnerError(result, res) {
  if (result.error === "not_found") { res.status(404).json({ error: "not found" }); return true }
  if (result.error === "forbidden") { res.status(403).json({ error: "you don't have permission to do this" }); return true }
  if (result.error) { res.status(400).json({ error: result.error }); return true }
  return false
}

async function update(req, res) {
  const { title, body } = req.body
  const result = await solutionService.updateSolution(req.user.id, req.params.id, title, body)
  if (mapOwnerError(result, res)) return
  res.json(result)
}

async function remove(req, res) {
  const result = await solutionService.deleteSolution(req.user.id, req.params.id)
  if (mapOwnerError(result, res)) return
  res.json(result)
}

async function addComment(req, res) {
  const result = await solutionService.addComment(req.user.id, req.params.id, req.body.body)
  if (mapOwnerError(result, res)) return
  res.json(result)
}

async function updateComment(req, res) {
  const result = await solutionService.updateComment(req.user.id, req.params.commentId, req.body.body)
  if (mapOwnerError(result, res)) return
  res.json(result)
}

async function removeComment(req, res) {
  const result = await solutionService.deleteComment(req.user.id, req.params.commentId)
  if (mapOwnerError(result, res)) return
  res.json(result)
}

module.exports = { list, getOne, publish, update, remove, addComment, updateComment, removeComment }
