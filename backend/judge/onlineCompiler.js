// Thin client for OnlineCompiler.io (https://onlinecompiler.io) - a hosted,
// card-free code-execution API. This replaces the EC2-hosted Docker runner
// (judgeServer.js over HTTP, or Docker directly in judge/runner.js) when
// ONLINE_COMPILER_API_KEY is set in the environment.
//
// Docs used to build this:
//   https://onlinecompiler.io/docs/run-code   (single run -> POST /api/run-code-sync/)
//   https://onlinecompiler.io/docs/run-tests  (batch grading -> POST /api/run-tests/)
//
// Keep the API key only in .env - never commit it to git.

const BASE = "https://api.onlinecompiler.io/api"

// CodeCourt's internal language id -> OnlineCompiler.io compiler id.
// Keep this in sync with frontend/src/utils/constants.ts's LANGUAGES array.
const COMPILER_MAP = {
  python: "python-3.14",
  javascript: "nodejs-24",
  cpp: "g++-15",
  java: "openjdk-25",
  c: "gcc-15",
  csharp: "dotnet-csharp-10",
  go: "go-1.26",
  rust: "rust-1.93",
  php: "php-8.5",
  typescript: "typescript-deno",
}

// Free plan's cap on tests-per-request for /api/run-tests/ - batches larger than
// this are chunked into multiple requests.
const FREE_PLAN_TESTS_PER_REQUEST = 32

function apiKey() {
  const key = process.env.ONLINE_COMPILER_API_KEY
  if (!key) throw new Error("ONLINE_COMPILER_API_KEY is not set")
  return key
}

function isConfigured() {
  return !!process.env.ONLINE_COMPILER_API_KEY
}

function compilerFor(language) {
  const compiler = COMPILER_MAP[language]
  if (!compiler) throw new Error(`Unsupported language for OnlineCompiler.io: ${language}`)
  return compiler
}

async function ocFetch(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: {
      Authorization: apiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = null }
  if (!res.ok) {
    const msg = (data && data.error) || text || `HTTP ${res.status}`
    throw new Error(`OnlineCompiler.io request failed (${res.status}): ${msg}`)
  }
  return data
}

// Looks like a compile-time error from stderr text - the same heuristic
// judge/runner.js (the local Docker runner) uses, since run-code-sync doesn't
// separate "failed to compile" from "ran and exited non-zero" in its response.
function looksLikeCompileError(stderr) {
  return /SyntaxError|error:/.test(stderr || "")
}

// --- Single run: "Run" / "Run Examples" -------------------------------------
// Mirrors judge/runner.js's run() return shape: { status, stdout, stderr, timeMs }
// so judge/execute.js can swap this in without touching any caller.
async function runOne(code, language, input = "") {
  const compiler = compilerFor(language)
  const data = await ocFetch("/run-code-sync/", { compiler, code, input, time_limit: 10 })

  const stdout = data.output || ""
  const stderr = data.error || ""
  const timeMs = Math.round(parseFloat(data.time || "0") * 1000)

  let status = "ok"
  if (data.exit_code === 124) status = "time_limit_exceeded"
  else if (data.exit_code === 137) status = "memory_limit_exceeded"
  else if (data.exit_code === 153) status = "output_limit_exceeded"
  else if (data.exit_code === 71) status = "internal_error"
  else if (data.exit_code !== 0) status = looksLikeCompileError(stderr) ? "compile_error" : "runtime_error"

  return { status, stdout, stderr, timeMs }
}

// --- Batch run against test cases: "Submit" ----------------------------------
// OnlineCompiler.io's run-tests endpoint judges every test itself (server-side
// output comparison with the "trim" checker, which matches judge/evaluator.js's
// own normalize() semantics closely enough), so this returns an already-graded
// per-case verdict rather than raw stdout to re-compare - hidden tests never get
// their real output sent back to us at all, which is also more honest grading.
const VERDICT_MAP = {
  accepted: "passed",
  wrong_answer: "wrong_answer",
  compilation_error: "compile_error",
  time_limit_exceeded: "time_limit_exceeded",
  memory_limit_exceeded: "memory_limit_exceeded",
  output_limit_exceeded: "output_limit_exceeded",
  runtime_error: "runtime_error",
  internal_error: "internal_error",
  skipped: "compile_error", // a skip almost always follows a failed compile upstream in the same request
}

// cases: [{ input, expected, hidden }]. Returns one entry per case, in order:
// { status: "passed" | "wrong_answer" | "compile_error" | "runtime_error" |
//   "time_limit_exceeded" | "memory_limit_exceeded" | "output_limit_exceeded" |
//   "internal_error", stdout, stderr, timeMs }
async function runBatch(code, language, cases) {
  const compiler = compilerFor(language)
  const out = new Array(cases.length)

  for (let start = 0; start < cases.length; start += FREE_PLAN_TESTS_PER_REQUEST) {
    const chunk = cases.slice(start, start + FREE_PLAN_TESTS_PER_REQUEST)
    const tests = chunk.map((c) => ({
      input: c.input || "",
      expected_output: c.expected,
      hidden: !!c.hidden,
    }))
    const data = await ocFetch("/run-tests/", {
      compiler, code, tests, time_limit: 10, checker: "trim",
    })

    for (let i = 0; i < chunk.length; i++) {
      const t = (data.tests && data.tests[i]) || { verdict: "internal_error", hidden: chunk[i].hidden }
      const status = VERDICT_MAP[t.verdict] || "internal_error"
      out[start + i] = {
        status,
        stdout: t.hidden ? "" : (t.output || ""),
        stderr: t.hidden ? "" : (t.error || ""),
        timeMs: t.hidden ? 0 : Math.round(parseFloat(t.time || "0") * 1000),
      }
    }
  }

  return out
}

module.exports = { runOne, runBatch, isConfigured, COMPILER_MAP }
