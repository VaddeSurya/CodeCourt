// Wraps judge/runner.js's `run()` so callers don't need to know whether code is
// actually executed locally (Docker present, e.g. on a dev machine), on the
// hosted OnlineCompiler.io API, or on a remote judge server reached over HTTP
// (the old EC2-hosted judgeServer.js).
//
// Priority, checked in this order:
//   1. ONLINE_COMPILER_API_KEY set -> OnlineCompiler.io (judge/onlineCompiler.js). No
//      Docker, no VM, no card - this is the production path now.
//   2. REMOTE_JUDGE_URL set -> old EC2 judge server (kept only as a fallback).
//   3. Neither set -> spawn Docker locally via judge/runner.js (local dev only).

const onlineCompiler = require("./onlineCompiler")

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
  if (onlineCompiler.isConfigured()) return onlineCompiler.runOne(code, language, input)
  if (process.env.REMOTE_JUDGE_URL) return runRemote(code, language, input)
  const { run } = require("./runner")
  return run(code, language, input)
}

module.exports = { executeCode }
