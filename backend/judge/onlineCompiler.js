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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Retries only transient failures, a limited number of times, then gives up for
// good - it does NOT retry forever:
//   - a 429 (rate-limited, account busy, OR the monthly run quota is used up -
//     OnlineCompiler.io answers all three of those the same way with 429, so
//     there is no way to tell "quota exhausted" apart from "briefly busy" from
//     the status code alone)
//   - a 5xx on their side
//   - the request never reaching them at all (no internet, DNS failure,
//     connection refused/reset, timeout - fetch() itself throws for these)
// A permanent problem (bad/missing API key -> 401, malformed request -> 400,
// unsupported language, etc.) is never retried - it fails immediately.
//
// If quota is genuinely exhausted or the internet is down for longer than these
// few retries cover (~11 seconds total), this still gives up and throws - by
// design. Retrying for minutes/hours would just leave a student staring at a
// spinner; better to fail clearly so worker.js can mark the submission as
// errored instead of leaving it stuck, and so "Run" can show a clear message.
const MAX_ATTEMPTS = 4 // 1 initial try + 3 retries
const RETRY_DELAYS_MS = [1000, 3000, 7000]

async function ocFetch(path, body) {
  let lastError

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let res
    try {
      res = await fetch(`${BASE}${path}`, {
        method: "POST",
        headers: {
          Authorization: apiKey(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      })
    } catch (networkErr) {
      // fetch() itself threw - no internet, DNS failure, connection refused, etc.
      lastError = new Error(`could not reach OnlineCompiler.io: ${networkErr.message}`)
      if (attempt < MAX_ATTEMPTS) { await sleep(RETRY_DELAYS_MS[attempt - 1]); continue }
      throw lastError
    }

    const text = await res.text()
    let data
    try { data = JSON.parse(text) } catch { data = null }

    if (res.ok) return data

    const msg = (data && data.error) || text || `HTTP ${res.status}`
    const err = new Error(`OnlineCompiler.io request failed (${res.status}): ${msg}`)

    const retryable = res.status === 429 || res.status >= 500
    if (retryable && attempt < MAX_ATTEMPTS) {
      lastError = err
      await sleep(RETRY_DELAYS_MS[attempt - 1])
      continue
    }
    throw err
  }

  throw lastError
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
