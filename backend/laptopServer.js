

require("dotenv").config()

// ---------------------------------------------------------------------------
// Shared setup
// ---------------------------------------------------------------------------
const express = require("express")
const pLimit = require("p-limit")
const { run } = require("./judge/runner")
const sequelize = require("./config/database")
const { evaluate } = require("./judge/evaluator")
const { Submission, TestCase, CaseResult } = require("./models")
const { notifyUser } = require("./socket")

const SECRET = process.env.JUDGE_SECRET || ""

const app = express()
app.use(express.json({ limit: "2mb" }))
const MAX_CONCURRENT_RUNS = Number(process.env.JUDGE_MAX_CONCURRENT) || 1
const dockerLimit = pLimit(MAX_CONCURRENT_RUNS)

app.post("/run", async (req, res) => {
  if (SECRET && req.headers["x-judge-secret"] !== SECRET) {
    return res.status(401).json({ error: "unauthorized" })
  }
  const { code, language, input } = req.body || {}
  if (!code || !language) return res.status(400).json({ error: "code and language required" })
  try {
    const result = await dockerLimit(() => run(code, language, input || ""))
    res.json(result)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.get("/health", (req, res) => res.json({
  status: "ok",
  running: dockerLimit.activeCount,
  waiting: dockerLimit.pendingCount,
  maxConcurrent: MAX_CONCURRENT_RUNS,
}))

const PORT = process.env.JUDGE_PORT || 4000
app.listen(PORT, () => console.log(`laptop judge server listening on port ${PORT}`))

async function claimNext() {
  const t = await sequelize.transaction()
  try {
    const [results] = await sequelize.query(
      "UPDATE submissions SET status = 'running' WHERE id = (SELECT id FROM submissions WHERE status = 'queued' ORDER BY received_at LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING id, question_id, language, code, user_id",
      { transaction: t }
    )
    await t.commit()
    return results[0] || null
  } catch (err) {
    try { await t.rollback() } catch {}
    console.error("error picking next submission:", err.message)
    return null
  }
}

async function localRunner(code, language, input) {
  return dockerLimit(() => run(code, language, input || ""))
}

async function judge(sub) {
  try {
    console.log("judging " + sub.id)
    const cases = await TestCase.findAll({
      where: { question_id: sub.question_id },
      order: [["position", "ASC"]],
    })
    const result = await evaluate({
      code: sub.code, language: sub.language,
      cases: cases.map(c => ({ input: c.input, expected: c.expected_output, hidden: c.hidden })),
      marks: cases.length,
    }, localRunner)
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

    if (sub.user_id) {
      notifyUser(sub.user_id, "submission-judged", {
        submissionId: sub.id, questionId: sub.question_id,
        verdict: result.verdict, passed: result.passedCount, total: result.total,
      })
    }
  } catch (err) {
    console.error(`judging ${sub.id} failed, marking internal_error:`, err.message)
    try {
      await Submission.update({
        status: "judged", verdict: "internal_error",
        passed_count: 0, total_count: 0, score_fraction: 0,
        judged_at: new Date(),
      }, { where: { id: sub.id } })
      if (sub.user_id) {
        notifyUser(sub.user_id, "submission-judged", {
          submissionId: sub.id, questionId: sub.question_id,
          verdict: "internal_error", passed: 0, total: 0,
        })
      }
    } catch (updateErr) {
      console.error(`could not even mark ${sub.id} as internal_error:`, updateErr.message)
    }
  }
}

async function pickAndJudge() {
  const sub = await claimNext()
  if (!sub) return false
  await judge(sub)
  return true
}

const WORKER_CONCURRENCY = Number(process.env.JUDGE_CONCURRENCY) || 1

async function workerLoop(laneId) {
  while (true) {
    const found = await pickAndJudge()
    if (!found) await new Promise(r => setTimeout(r, 2000))
  }
}

async function startWorker() {
  await sequelize.authenticate()
  console.log(`grading worker started (concurrency: ${WORKER_CONCURRENCY})`)
  Promise.all(Array.from({ length: WORKER_CONCURRENCY }, (_, i) => workerLoop(i)))
}
startWorker()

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