// Route the per-case fallback loop through execute.js's priority chain (OnlineCompiler.io ->
// REMOTE_JUDGE_URL -> local Docker) instead of calling runner.js's local Docker spawn directly.
// Without this, worker.js could never delegate grading to a remote judge box (e.g. your own
// laptop over ngrok) even when REMOTE_JUDGE_URL was set - only the synchronous "Run" endpoints
// (which already go through execute.js) could.
const { executeCode: defaultRun } = require("./execute");
const onlineCompiler = require("./onlineCompiler");
const pLimit = require("p-limit");

// Output comparison rule (document this in your README):
// - normalise line endings (\r\n -> \n)
// - strip trailing spaces/tabs on every line
// - ignore trailing blank lines at the end of the output
// - everything else (case, inner spaces, line order) must match exactly
function normalize(text) {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/\n+$/, "");
}

function outputsMatch(actual, expected) {
  return normalize(actual) === normalize(expected);
} 

const PRIORITY = ["internal_error", "compile_error", "runtime_error", "memory_limit_exceeded", "time_limit_exceeded", "output_limit_exceeded", "wrong_answer"];

// cases: [{ input, expected, hidden }]. The runner is injectable so scoring can be tested without executing code.
// When ONLINE_COMPILER_API_KEY is set and no runner override was passed, every case is judged
// in one batched call to OnlineCompiler.io's run-tests endpoint instead of looping Docker runs
// one case at a time - this is what lets worker.js run with no Docker and no EC2 box at all.
async function evaluate({ code, language, cases, marks }, runner = defaultRun) {
  if (runner === defaultRun && onlineCompiler.isConfigured()) {
    return evaluateBatch({ code, language, cases, marks });
  }

  // Run cases concurrently instead of one at a time - with a heavy test suite (hundreds of
  // cases), a strict one-by-one loop means every single case pays its own full round trip
  // (network + a brand new Docker container) before the next one even starts, which adds up
  // to minutes. This caps how many run at once (JUDGE_CASE_CONCURRENCY, default 4) rather than
  // firing all of them at the same instant - judgeServer.js's own JUDGE_MAX_CONCURRENT limit on
  // the judge box still applies on top of this, so raise both together to actually go faster.
  const concurrency = Number(process.env.JUDGE_CASE_CONCURRENCY) || 4;
  const limit = pLimit(concurrency);

  const results = await Promise.all(cases.map((c, i) => limit(async () => {
    const r = await runner(code, language, c.input);
    let status;
    if (r.status !== "ok") status = r.status;
    else status = outputsMatch(r.stdout, c.expected) ? "passed" : "wrong_answer";
    return {
      index: i, hidden: !!c.hidden, status, passed: status === "passed",
      input: c.input, expected: c.expected, stdout: r.stdout, stderr: r.stderr, timeMs: r.timeMs,
    };
  })));

  return scoreResults(results, marks);
}

// OnlineCompiler.io's run-tests already judges each case server-side (verdict is
// "passed"/"wrong_answer"/etc directly, not a raw run to re-compare), and never
// sends back a hidden case's real stdout/stderr - only its verdict.
async function evaluateBatch({ code, language, cases, marks }) {
  const batch = await onlineCompiler.runBatch(code, language, cases);
  const results = batch.map((r, i) => ({
    index: i, hidden: !!cases[i].hidden, status: r.status, passed: r.status === "passed",
    input: cases[i].input, expected: cases[i].expected, stdout: r.stdout, stderr: r.stderr, timeMs: r.timeMs,
  }));
  return scoreResults(results, marks);
}

function scoreResults(results, marks) {
  const passedCount = results.filter((x) => x.passed).length;
  const total = results.length;
  const score = total === 0 ? 0 : (passedCount / total) * marks; // full precision

  let verdict = "accepted";
  if (passedCount < total) {
    const failed = results.filter((x) => !x.passed).map((x) => x.status);
    verdict = PRIORITY.find((p) => failed.includes(p)) || "wrong_answer";
  }
  return { verdict, passedCount, total, score, marks, results };
}

function displayScore(score) {
  return Math.round(score * 100) / 100;
}

// The ONLY shape a candidate-facing API may return.
function toCandidateView(evaluation) {
  return {
    verdict: evaluation.verdict,
    passedCount: evaluation.passedCount,
    total: evaluation.total,
    cases: evaluation.results.map((r) =>
      r.hidden
        ? { index: r.index, hidden: true, passed: r.passed, status: r.status }
        : { index: r.index, hidden: false, passed: r.passed, status: r.status,
            input: r.input, expected: r.expected, stdout: r.stdout, stderr: r.stderr }
    ),
  };
}

module.exports = { normalize, outputsMatch, evaluate, displayScore, toCandidateView };
