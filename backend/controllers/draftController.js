const draftService = require("../services/draftService")

async function save(req, res) {
  try {
    const { questionId, assessmentId, language, code } = req.body
    if (!questionId || !language) return res.status(400).json({ error: "questionId and language required" })
    const draft = await draftService.saveDraft(req.user.id, questionId, assessmentId || null, language, code || "")
    res.json({ saved: true, savedAt: draft.saved_at })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to save draft" })
  }
}

async function get(req, res) {
  try {
    const { questionId, assessmentId, language } = req.query
    if (!questionId || !language) return res.status(400).json({ error: "questionId and language required" })
    const draft = await draftService.getDraft(req.user.id, questionId, assessmentId || null, language)
    res.json(draft ? { code: draft.code, language: draft.language, savedAt: draft.saved_at } : { code: null })
  } catch (err) {
    res.status(500).json({ error: "Failed to get draft" })
  }
}

async function getAll(req, res) {
  try {
    const { assessmentId } = req.query
    const drafts = await draftService.getAllDrafts(req.user.id, assessmentId || null)
    res.json(drafts.map(d => ({ questionId: d.question_id, language: d.language, code: d.code, savedAt: d.saved_at })))
  } catch (err) {
    res.status(500).json({ error: "Failed to get drafts" })
  }
}

module.exports = { save, get, getAll }

async function getUserDrafts(req, res) {
  try {
    const draftService = require("../services/draftService")
    const drafts = await draftService.getUserDrafts(req.params.userId, req.params.assessmentId)
    res.json(drafts.map(function(d) {
      return { questionId: d.question_id, language: d.language, code: d.code, savedAt: d.saved_at }
    }))
  } catch (err) {
    res.status(500).json({ error: "Failed to get user drafts" })
  }
}

module.exports.getUserDrafts = getUserDrafts
