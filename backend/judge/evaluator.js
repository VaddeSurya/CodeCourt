const { run: defaultRun } = require("./runner");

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
async function evaluate({ code, language, cases, marks }, runner = defaultRun) {
  const results = [];
  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    const r = await runner(code, language, c.input);
    let status;
    if (r.status !== "ok") status = r.status;
    else status = outputsMatch(r.stdout, c.expected) ? "passed" : "wrong_answer";
    results.push({
      index: i, hidden: !!c.hidden, status, passed: status === "passed",
      input: c.input, expected: c.expected, stdout: r.stdout, stderr: r.stderr, timeMs: r.timeMs,
    });
  }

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
