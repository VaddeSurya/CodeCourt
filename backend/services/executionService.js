const { executeCode } = require("../judge/execute")
const { outputsMatch } = require("../judge/evaluator")
const { TestCase, Submission, CaseResult } = require("../models")

async function runCustomInput(code, language, input) {
  return executeCode(code, language, input)
}

async function runVisibleCases(questionId, code, language) {
  const cases = await TestCase.findAll({
    where: { question_id: questionId, hidden: false },
    order: [["position", "ASC"]],
  })
  if (cases.length === 0) return null
  const results = []
  for (const testCase of cases) {
    const runResult = await executeCode(code, language, testCase.input)
    const passed = runResult.status === "ok" && outputsMatch(runResult.stdout, testCase.expected_output)
    results.push({
      position: testCase.position,
      passed,
      status: runResult.status === "ok" ? (passed ? "passed" : "wrong_answer") : runResult.status,
      input: testCase.input,
      expected: testCase.expected_output,
      stdout: runResult.stdout,
      stderr: runResult.stderr,
      timeMs: runResult.timeMs,
    })
  }
  return results
}

async function createSubmission(userId, questionId, language, code, assessmentId) {
  const cases = await TestCase.findAll({ where: { question_id: questionId } })
  if (cases.length === 0) return null
  const submission = await Submission.create({
    user_id: userId,
    question_id: questionId,
    language,
    code,
    assessment_id: assessmentId || null,
  })
  return { submissionId: submission.id, status: submission.status }
}

async function getSubmissionResult(submissionId) {
  const submission = await Submission.findByPk(submissionId, {
    attributes: ["id", "status", "verdict", "passed_count", "total_count", "score_fraction", "judged_at"],
  })
  if (!submission) return null
  const caseResults = await CaseResult.findAll({
    where: { submission_id: submissionId },
    include: [{ model: TestCase, attributes: ["position", "hidden", "input", "expected_output"] }],
  })
  const cases = caseResults
    .sort((a, b) => a.TestCase.position - b.TestCase.position)
    .map(caseResult => {
      if (caseResult.TestCase.hidden) {
        return {
          position: caseResult.TestCase.position,
          hidden: true,
          passed: caseResult.status === "passed",
          status: caseResult.status,
        }
      }
      return {
        position: caseResult.TestCase.position,
        hidden: false,
        passed: caseResult.status === "passed",
        status: caseResult.status,
        input: caseResult.TestCase.input,
        expected: caseResult.TestCase.expected_output,
        stdout: caseResult.stdout,
        stderr: caseResult.stderr,
        timeMs: caseResult.time_ms,
      }
    })
  return { ...submission.toJSON(), cases }
}

module.exports = { runCustomInput, runVisibleCases, createSubmission, getSubmissionResult }
