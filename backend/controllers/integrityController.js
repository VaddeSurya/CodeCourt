const integrityService = require("../services/integrityService")

async function log(req, res) {
  try {
    const { assessmentId, eventType, questionIndex, questionTitle, details } = req.body
    if (!assessmentId || !eventType) return res.status(400).json({ error: "assessmentId and eventType required" })
    const event = await integrityService.logEvent(req.user.id, assessmentId, eventType, questionIndex, questionTitle, details)
    if (!event) return res.status(404).json({ error: "attempt not found" })
    res.json({ logged: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to log event" })
  }
}

async function getEvents(req, res) {
  try {
    const events = await integrityService.getEvents(req.params.assessmentId, req.params.userId)
    res.json(events)
  } catch (err) {
    res.status(500).json({ error: "Failed to get events" })
  }
}

module.exports = { log, getEvents }
