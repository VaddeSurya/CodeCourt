// Wraps judge/runner.js's `run()` so callers don't need to know whether code is
// actually executed locally (Docker present, e.g. on the EC2 worker box) or on a
// remote judge server reached over HTTP (e.g. when this process runs on Render,
// which has no Docker daemon available).
//
// Set REMOTE_JUDGE_URL (and optionally JUDGE_SECRET) in the environment to route
// execution to a remote judge server instead of spawning Docker in this process.

async function runRemote(code, language, input) {
  const base = process.env.REMOTE_JUDGE_URL.replace(/\/$/, "")
  const res = await fetch(`${base}/run`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-judge-secret": process.env.JUDGE_SECRET || "",
    },
    body: JSON.stringify({ code, language, input }),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(`remote judge request failed (${res.status}): ${text}`)
  }
  return res.json()
}

async function executeCode(code, language, input = "") {
  if (process.env.REMOTE_JUDGE_URL) return runRemote(code, language, input)
  const { run } = require("./runner")
  return run(code, language, input)
}

module.exports = { executeCode }
