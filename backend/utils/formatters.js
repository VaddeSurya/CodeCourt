function formatUser(user) {
  return { id: user.id, name: user.name, email: user.email, is_admin: user.is_admin || false }
}

function formatCaseResult(cr, showHidden) {
  const base = { position: cr.position, passed: cr.passed, status: cr.status }
  if (showHidden || !cr.TestCase?.hidden) {
    base.input = cr.TestCase?.input
    base.expected = cr.TestCase?.expected_output
    base.stdout = cr.stdout
    base.stderr = cr.stderr
  }
  base.hidden = cr.TestCase?.hidden || false
  return base
}

function formatSubmission(sub) {
  return {
    id: sub.id, language: sub.language, status: sub.status,
    passed_count: sub.passed_count, total_count: sub.total_count,
    score_fraction: sub.score_fraction, received_at: sub.received_at, judged_at: sub.judged_at,
  }
}

function formatSubmissionAdmin(sub) {
  return { ...formatSubmission(sub), code: sub.code, verdict: sub.verdict }
}

module.exports = { formatUser, formatCaseResult, formatSubmission, formatSubmissionAdmin }
