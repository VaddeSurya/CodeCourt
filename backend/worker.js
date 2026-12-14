const { notifyUser } = require("./socket")
require("dotenv").config()
const sequelize = require("./config/database")
const { evaluate } = require("./judge/evaluator")
const { Submission, TestCase, CaseResult } = require("./models")

// Step 1: pick the next queued submission and mark it "running". This is its own
// try/catch because the transaction is only safe to roll back BEFORE it commits -
// rolling back an already-committed transaction throws its own error, which is
// exactly the bug this used to have (a bare "catch { await t.rollback() }" around
// the whole function, even after commit had already succeeded further down).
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

// Step 2: judge a submission that's already been claimed (marked "running" and
// committed). From this point on, ANY failure here (OnlineCompiler.io down,
// monthly quota exhausted, a network blip that outlasted ocFetch's retries, a DB
// hiccup writing results, etc.) must explicitly resolve the submission instead of
// leaving it stuck showing "running"/"judging..." forever - that was the bug.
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

    if (sub.user_id) {
      notifyUser(sub.user_id, "submission-judged", {
        submissionId: sub.id,
        questionId: sub.question_id,
        verdict: result.verdict,
        passed: result.passedCount,
        total: result.total,
      })
    }
  } catch (err) {
    // Covers: OnlineCompiler.io unreachable/quota exhausted after ocFetch's own
    // retries gave up, or any other failure while judging. Mark it resolved (not
    // stuck) so the student sees a clear result instead of an endless spinner, and
    // so this row is never picked up again (only "queued" rows are eligible).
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

// --- ORIGINAL single-lane loop - kept here, commented out, as a rollback path.
// It is NOT used anymore; the multi-lane version below (main()) replaces it.
// To roll back: delete/comment the CONCURRENCY/loop(laneId)/main() block below
// this one, and uncomment this block instead.
//
// async function loop() {
//   await sequelize.authenticate()
//   console.log("worker started")
//   while (true) {
//     const found = await pickAndJudge()
//     if (!found) await new Promise(r => setTimeout(r, 2000))
//   }
// }
// loop()

// How many submissions to judge at the same time. Each "lane" below is just a loop
// making one HTTP call to OnlineCompiler.io at a time and waiting on it - since the
// work happens on their servers, not here, running several lanes concurrently in
// this one Node process is enough to get real parallelism (no extra processes or
// threads needed). The SQL in pickAndJudge() uses "FOR UPDATE SKIP LOCKED", which is
// built exactly for this: multiple lanes can poll the same queue at once and will
// never both grab the same submission.
const CONCURRENCY = Number(process.env.JUDGE_CONCURRENCY) || 3

async function loop(laneId) {
  while (true) {
    const found = await pickAndJudge()
    if (!found) await new Promise(r => setTimeout(r, 2000))
  }
}

async function main() {
  await sequelize.authenticate()
  console.log(`worker started (concurrency: ${CONCURRENCY})`)
  await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => loop(i)))
}
main()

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
