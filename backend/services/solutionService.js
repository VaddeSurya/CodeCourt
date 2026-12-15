const { Question, Submission, Solution, SolutionComment, User } = require("../models")

// A question is "public" exactly when it has no owning org - that's the same rule
// questionService.getAllPublished() already uses for the practice question list.
// Org-owned questions (including every question used inside an assessment) are never public.
function isPublicQuestion(question) {
  return !!question && question.org_id === null
}

async function listSolutions(questionId) {
  const question = await Question.findByPk(questionId, { attributes: ["id", "org_id"] })
  if (!isPublicQuestion(question)) return null

  const solutions = await Solution.findAll({
    where: { question_id: questionId },
    include: [{ model: User, attributes: ["id", "name"] }],
    order: [["created_at", "DESC"]],
  })
  const comments = await SolutionComment.findAll({
    where: { solution_id: solutions.map(s => s.id) },
    attributes: ["solution_id"],
  })
  const commentCounts = {}
  for (const c of comments) commentCounts[c.solution_id] = (commentCounts[c.solution_id] || 0) + 1

  return solutions.map(s => ({
    id: s.id,
    title: s.title,
    language: s.language,
    author: s.User.name,
    createdAt: s.created_at,
    commentCount: commentCounts[s.id] || 0,
  }))
}

async function getSolution(solutionId) {
  const solution = await Solution.findByPk(solutionId, { include: [{ model: User, attributes: ["id", "name"] }] })
  if (!solution) return null

  const question = await Question.findByPk(solution.question_id, { attributes: ["id", "org_id"] })
  if (!isPublicQuestion(question)) return null

  const comments = await SolutionComment.findAll({
    where: { solution_id: solutionId },
    include: [{ model: User, attributes: ["id", "name"] }],
    order: [["created_at", "ASC"]],
  })

  return {
    id: solution.id,
    title: solution.title,
    body: solution.body,
    language: solution.language,
    code: solution.code,
    authorId: solution.user_id,
    author: solution.User.name,
    createdAt: solution.created_at,
    comments: comments.map(c => ({
      id: c.id, body: c.body, authorId: c.user_id, author: c.User.name, createdAt: c.created_at,
    })),
  }
}

async function publishSolution(userId, questionId, submissionId, title, body) {
  if (!title || !title.trim()) return { error: "title is required" }

  const question = await Question.findByPk(questionId, { attributes: ["id", "org_id"] })
  if (!isPublicQuestion(question)) return { error: "solutions can only be published for public practice questions" }

  const submission = await Submission.findByPk(submissionId)
  if (!submission || submission.user_id !== userId) return { error: "submission not found" }
  if (submission.question_id !== questionId) return { error: "that submission does not belong to this question" }
  // Belt and braces: even if a question were ever both public and used in an assessment,
  // a submission made during a timed attempt can never be turned into a public solution.
  if (submission.assessment_id) return { error: "assessment submissions cannot be published" }
  if (submission.verdict !== "accepted") return { error: "only an accepted submission can be published" }

  const solution = await Solution.create({
    question_id: questionId,
    user_id: userId,
    title: title.trim(),
    body: body || null,
    language: submission.language,
    code: submission.code,
  })
  return { id: solution.id }
}

async function updateSolution(userId, solutionId, title, body) {
  const solution = await Solution.findByPk(solutionId)
  if (!solution) return { error: "not_found" }
  if (solution.user_id !== userId) return { error: "forbidden" }
  if (title !== undefined && !title.trim()) return { error: "title cannot be empty" }
  await solution.update({
    title: title !== undefined ? title.trim() : solution.title,
    body: body !== undefined ? body : solution.body,
    updated_at: new Date(),
  })
  return { id: solution.id }
}

async function deleteSolution(userId, solutionId) {
  const solution = await Solution.findByPk(solutionId)
  if (!solution) return { error: "not_found" }
  if (solution.user_id !== userId) return { error: "forbidden" }
  await SolutionComment.destroy({ where: { solution_id: solutionId } })
  await solution.destroy()
  return { ok: true }
}

async function addComment(userId, solutionId, body) {
  if (!body || !body.trim()) return { error: "comment cannot be empty" }
  const solution = await Solution.findByPk(solutionId, { attributes: ["id", "question_id"] })
  if (!solution) return { error: "not_found" }
  const question = await Question.findByPk(solution.question_id, { attributes: ["id", "org_id"] })
  if (!isPublicQuestion(question)) return { error: "not_found" }

  const comment = await SolutionComment.create({ solution_id: solutionId, user_id: userId, body: body.trim() })
  return { id: comment.id }
}

async function updateComment(userId, commentId, body) {
  const comment = await SolutionComment.findByPk(commentId)
  if (!comment) return { error: "not_found" }
  if (comment.user_id !== userId) return { error: "forbidden" }
  if (!body || !body.trim()) return { error: "comment cannot be empty" }
  await comment.update({ body: body.trim(), updated_at: new Date() })
  return { id: comment.id }
}

async function deleteComment(userId, commentId) {
  const comment = await SolutionComment.findByPk(commentId)
  if (!comment) return { error: "not_found" }
  if (comment.user_id !== userId) return { error: "forbidden" }
  await comment.destroy()
  return { ok: true }
}

module.exports = {
  listSolutions, getSolution, publishSolution, updateSolution, deleteSolution,
  addComment, updateComment, deleteComment,
}
