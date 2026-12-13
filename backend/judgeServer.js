// Small standalone HTTP server meant to run on the EC2 box (or any machine with a
// real Docker daemon). It exposes the same code-execution logic from judge/runner.js
// over HTTP, so the main backend (hosted on Render, which has no Docker) can delegate
// "Run Code" / "Run Examples" requests to it instead of failing outright.
//
// This is separate from worker.js: worker.js polls the `submissions` table directly
// for queued assessment submissions (the grading flow). This server instead answers
// synchronous, on-demand "run this code right now" requests from the main backend.

require("dotenv").config()
const express = require("express")
const { run } = require("./judge/runner")

const app = express()
app.use(express.json({ limit: "2mb" }))

const SECRET = process.env.JUDGE_SECRET || ""

app.post("/run", async (req, res) => {
  if (SECRET && req.headers["x-judge-secret"] !== SECRET) {
    return res.status(401).json({ error: "unauthorized" })
  }
  const { code, language, input } = req.body || {}
  if (!code || !language) return res.status(400).json({ error: "code and language required" })
  try {
    const result = await run(code, language, input || "")
    res.json(result)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.get("/health", (req, res) => res.json({ status: "ok" }))

const PORT = process.env.JUDGE_PORT || 4000
app.listen(PORT, () => console.log(`judge server listening on port ${PORT}`))
