const { executeCode } = require("../judge/execute")
const { outputsMatch } = require("../judge/evaluator")
const { TestCase, Submission, CaseResult, Attempt, AssessmentQuestion, Assessment } = require("../models")
const { canViewResults } = require("./permissionService")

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
  // When this submission is tied to an assessment attempt, the server - not the browser's
  // countdown timer - must be the one deciding whether the attempt is still open. Otherwise
  // a student can keep calling this endpoint directly after time is up (or without ever
  // starting the assessment) and it would still get graded.
  if (assessmentId) {
    const link = await AssessmentQuestion.findOne({ where: { assessment_id: assessmentId, question_id: questionId } })
    if (!link) return { error: "this question is not part of the given assessment" }

    const attempt = await Attempt.findOne({ where: { assessment_id: assessmentId, user_id: userId } })
    if (!attempt) return { error: "you have not started this assessment" }

    if (attempt.status === "finished") return { error: "this assessment attempt has already finished" }

    if (new Date() > new Date(attempt.ends_at)) {
      // Close it out server-side too, so it stops showing as "in progress" anywhere else.
      await attempt.update({ status: "finished", finished_at: attempt.ends_at })
      return { error: "the time for this assessment has ended" }
    }
  }

  const cases = await TestCase.findAll({ where: { question_id: questionId } })
  if (cases.length === 0) return { error: "question not found or has no cases" }

  const submission = await Submission.create({
    user_id: userId,
    question_id: questionId,
    language,
    code,
    assessment_id: assessmentId || null,
  })
  return { submissionId: submission.id, status: submission.status }
}

async function getSubmissionResult(submissionId, requestingUserId) {
  const submission = await Submission.findByPk(submissionId, {
    attributes: ["id", "user_id", "assessment_id", "status", "verdict", "passed_count", "total_count", "score_fraction", "judged_at"],
  })
  if (!submission) return { error: "not_found" }

  // Only the submission's own author may view it, unless a reviewer/author in the owning
  // org has been granted view-results access on the assessment it belongs to. Without this,
  // any logged-in user could read anyone else's code and hidden-case results just by
  // changing the id in the URL.
  if (submission.user_id !== requestingUserId) {
    let allowed = false
    if (submission.assessment_id) {
      const assessment = await Assessment.findByPk(submission.assessment_id, { attributes: ["id", "org_id"] })
      if (assessment) allowed = await canViewResults(assessment.id, requestingUserId, assessment.org_id)
    }
    if (!allowed) return { error: "forbidden" }
  }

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
