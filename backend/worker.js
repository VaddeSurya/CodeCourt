const { notifyUser } = require("./socket")
require("dotenv").config()
const sequelize = require("./config/database")
const { evaluate } = require("./judge/evaluator")
const { Submission, TestCase, CaseResult } = require("./models")

async function pickAndJudge() {
  const t = await sequelize.transaction()
  try {
    const [results] = await sequelize.query(
      "UPDATE submissions SET status = 'running' WHERE id = (SELECT id FROM submissions WHERE status = 'queued' ORDER BY received_at LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING id, question_id, language, code, user_id",
      { transaction: t }
    )
    await t.commit()
    if (results.length === 0) return false
    const sub = results[0]
    console.log("judging " + sub.id)
    const cases = await TestCase.findAll({
      where: { question_id: sub.question_id },
      order: [["position", "ASC"]],
    })
    const result = await evaluate({
      code: sub.code, language: sub.language,
      cases: cases.map(c => ({ input: c.input, expected: c.expected_output, hidden: c.hidden })),
      marks: cases.length,
    })
    for (let i = 0; i < cases.length; i++) {
      const r = result.results[i]
      await CaseResult.create({
        submission_id: sub.id, case_id: cases[i].id,
        status: r.status, stdout: r.stdout, stderr: r.stderr, time_ms: r.timeMs,
      })
    }
    await Submission.update({
      status: "judged", verdict: result.verdict,
      passed_count: result.passedCount, total_count: result.total,
      score_fraction: result.total === 0 ? 0 : result.passedCount / result.total,
      judged_at: new Date(),
    }, { where: { id: sub.id } })
    console.log(sub.id + " -> " + result.verdict + " (" + result.passedCount + "/" + result.total + ")")

    // Send socket notification to user
    if (sub.user_id) {
      notifyUser(sub.user_id, "submission-judged", {
        submissionId: sub.id,
        questionId: sub.question_id,
        verdict: result.verdict,
        passed: result.passedCount,
        total: result.total,
      })
    }

    return true
  } catch (err) {
    await t.rollback()
    console.error("error:", err.message)
    return false
  }
}

async function loop() {
  await sequelize.authenticate()
  console.log("worker started")
  while (true) {
    const found = await pickAndJudge()
    if (!found) await new Promise(r => setTimeout(r, 2000))
  }
}
loop()

async function autoCloseExpired() {
  const { Attempt } = require("./models")
  const { Op } = require("sequelize")
  try {
    const expired = await Attempt.findAll({
      where: { status: "in_progress", ends_at: { [Op.lt]: new Date() } }
    })
    for (const attempt of expired) {
      await attempt.update({ status: "finished", finished_at: attempt.ends_at })
      console.log("auto-closed expired attempt:", attempt.id)
    }
  } catch (err) {
    console.error("auto-close error:", err.message)
  }
}

setInterval(autoCloseExpired, 10000)
