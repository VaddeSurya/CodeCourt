const { Assessment, AssessmentQuestion, Invitation, Attempt, Question, User, Submission, CaseResult, TestCase, Organisation, IntegrityEvent } = require("../models")

function findBestSubmission(submissions, marks) {
  let bestSub = null
  let bestScore = 0
  for (const sub of submissions) {
    const sc = (sub.score_fraction || 0) * (marks || 0)
    if (sc > bestScore || !bestSub) { bestScore = sc; bestSub = sub }
  }
  return { bestSub, bestScore }
}

function formatCaseResult(cr, showHidden) {
  const tc = cr.TestCase || {}
  const hidden = tc.hidden
  return {
    caseId: cr.case_id, position: tc.position, hidden, status: cr.status,
    input: hidden && !showHidden ? null : tc.input,
    expectedOutput: hidden && !showHidden ? null : tc.expected_output,
    stdout: hidden && !showHidden ? null : cr.stdout,
    stderr: hidden && !showHidden ? null : cr.stderr,
    timeMs: cr.time_ms,
  }
}

function formatSubmission(sub, marks, isBest) {
  const cases = (sub.CaseResults || [])
    .map(cr => formatCaseResult(cr, false))
    .sort((a, b) => (a.position || 0) - (b.position || 0))
  return {
    id: sub.id, language: sub.language, code: sub.code, status: sub.status, verdict: sub.verdict,
    passedCount: sub.passed_count, totalCount: sub.total_count, scoreFraction: sub.score_fraction,
    score: Math.round((sub.score_fraction || 0) * marks * 100) / 100,
    submittedAt: sub.received_at, isBest, caseResults: cases,
  }
}

function formatSubmissionAdmin(sub, marks, isBest) {
  const cases = (sub.CaseResults || [])
    .map(cr => formatCaseResult(cr, true))
    .sort((a, b) => (a.position || 0) - (b.position || 0))
  return {
    id: sub.id, language: sub.language, code: sub.code, status: sub.status, verdict: sub.verdict,
    passedCount: sub.passed_count, totalCount: sub.total_count, scoreFraction: sub.score_fraction,
    score: Math.round((sub.score_fraction || 0) * marks * 100) / 100,
    submittedAt: sub.received_at, isBest, caseResults: cases,
  }
}

async function getDetailedQuestions(assessmentId, userId, marks, showHidden) {
  const assessmentQuestions = await AssessmentQuestion.findAll({
    where: { assessment_id: assessmentId },
    include: [{ model: Question, attributes: ["id", "title", "difficulty"] }],
    order: [["position", "ASC"]],
  })

  const questionsData = []
  let totalScore = 0
  let totalMarks = 0

  for (const aq of assessmentQuestions) {
    totalMarks += aq.marks || 0
    const submissions = await Submission.findAll({
      where: { user_id: userId, question_id: aq.question_id, assessment_id: assessmentId },
      order: [["received_at", "DESC"]],
      include: [{ model: CaseResult, include: [{ model: TestCase, attributes: ["id", "position", "hidden", "input", "expected_output"] }] }],
    })

    const { bestSub, bestScore } = findBestSubmission(submissions, aq.marks)
    totalScore += bestScore

    const formatter = showHidden ? formatSubmissionAdmin : formatSubmission
    const subsData = submissions.map(sub => formatter(sub, aq.marks, bestSub && sub.id === bestSub.id))

    questionsData.push({
      questionId: aq.question_id, position: aq.position, marks: aq.marks,
      title: aq.Question ? aq.Question.title : "Unknown",
      difficulty: aq.Question ? aq.Question.difficulty : null,
      earnedMarks: Math.round(bestScore * 100) / 100,
      submissionCount: submissions.length, submissions: subsData,
    })
  }

  return { questionsData, totalScore: Math.round(totalScore * 100) / 100, totalMarks }
}

async function getAssessmentResults(assessmentId, orgId) {
  const assessment = await Assessment.findOne({ where: { id: assessmentId, org_id: orgId } })
  if (!assessment) return null
  const attempts = await Attempt.findAll({
    where: { assessment_id: assessmentId },
    include: [{ model: User, attributes: ["id", "name", "email"] }],
    order: [["started_at", "ASC"]],
  })
  const assessmentQuestions = await AssessmentQuestion.findAll({ where: { assessment_id: assessmentId } })
  const questionIds = assessmentQuestions.map(aq => aq.question_id)
  const integrityEvents = await IntegrityEvent.findAll({ where: { assessment_id: assessmentId }, attributes: ["user_id"] })
  const violationCounts = {}
  for (const ev of integrityEvents) violationCounts[ev.user_id] = (violationCounts[ev.user_id] || 0) + 1
  const results = []
  for (const attempt of attempts) {
    const submissions = await Submission.findAll({
      where: { user_id: attempt.user_id, question_id: questionIds, status: "judged", assessment_id: assessmentId },
      attributes: ["question_id", "verdict", "passed_count", "total_count", "score_fraction"],
      order: [["received_at", "DESC"]],
    })
    const bestByQuestion = {}
    for (const sub of submissions) {
      const qid = sub.question_id
      if (!bestByQuestion[qid] || sub.score_fraction > bestByQuestion[qid].score_fraction) bestByQuestion[qid] = sub
    }
    let totalScore = 0
    let totalMarks = 0
    for (const aq of assessmentQuestions) {
      totalMarks += aq.marks
      const best = bestByQuestion[aq.question_id]
      if (best) totalScore += (best.score_fraction || 0) * aq.marks
    }
    results.push({
      user: attempt.User.toJSON(), status: attempt.status,
      startedAt: attempt.started_at, finishedAt: attempt.finished_at,
      totalScore: Math.round(totalScore * 100) / 100, totalMarks,
      integrityViolations: violationCounts[attempt.user_id] || 0,
      questionResults: assessmentQuestions.map(aq => ({
        questionId: aq.question_id, marks: aq.marks,
        best: bestByQuestion[aq.question_id] ? {
          verdict: bestByQuestion[aq.question_id].verdict,
          passedCount: bestByQuestion[aq.question_id].passed_count,
          totalCount: bestByQuestion[aq.question_id].total_count,
          score: Math.round((bestByQuestion[aq.question_id].score_fraction || 0) * aq.marks * 100) / 100,
        } : null,
      })),
    })
  }
  return { assessment: assessment.toJSON(), results }
}

async function getMyAttempts(userId) {
  const attempts = await Attempt.findAll({
    where: { user_id: userId },
    include: [{ model: Assessment, include: [{ model: Organisation, attributes: ["id", "name"] }, { model: AssessmentQuestion, attributes: ["question_id", "marks"] }] }],
    order: [["started_at", "DESC"]],
  })
  const results = []
  for (const attempt of attempts) {
    const a = attempt.Assessment
    if (!a) continue
    const totalMarks = (a.AssessmentQuestions || []).reduce((sum, q) => sum + (q.marks || 0), 0)
    let totalScore = 0
    if (attempt.status === "finished") {
      for (const aq of (a.AssessmentQuestions || [])) {
        const best = await Submission.findOne({
          where: { user_id: userId, question_id: aq.question_id, assessment_id: a.id },
          order: [["score_fraction", "DESC"]], attributes: ["score_fraction"],
        })
        if (best) totalScore += (best.score_fraction || 0) * (aq.marks || 0)
      }
    }
    // Use the duration actually honored for THIS attempt (frozen at start time via started_at/ends_at),
    // not the assessment's current duration_minutes - an owner edit after the fact must not retroactively
    // change what's shown for a past attempt.
    const actualDurationMinutes = attempt.started_at && attempt.ends_at
      ? Math.round((new Date(attempt.ends_at).getTime() - new Date(attempt.started_at).getTime()) / 60000)
      : a.duration_minutes
    results.push({
      attemptId: attempt.id, status: attempt.status,
      startedAt: attempt.started_at, endsAt: attempt.ends_at, finishedAt: attempt.finished_at,
      assessment: { id: a.id, title: a.title, durationMinutes: actualDurationMinutes, orgName: a.Organisation ? a.Organisation.name : null, resultsReleased: a.results_released || false },
      totalMarks, totalScore: Math.round(totalScore * 100) / 100,
    })
  }
  return results
}

async function getMyAssessmentResults(userId, assessmentId) {
  const attempt = await Attempt.findOne({ where: { user_id: userId, assessment_id: assessmentId } })
  if (!attempt) return null
  const assessment = await Assessment.findOne({ where: { id: assessmentId }, include: [{ model: Organisation, attributes: ["id", "name"] }] })
  if (!assessment) return null
  if (!assessment.results_released) return { pending: true, message: "Results have not been released yet" }
  const { questionsData, totalScore, totalMarks } = await getDetailedQuestions(assessmentId, userId, null, false)
  // Use the duration actually honored for THIS attempt (frozen at start time via started_at/ends_at),
  // not the assessment's current duration_minutes - the owner may have edited the timing since this
  // student took the exam, and that edit must not retroactively change what's shown for past attempts.
  const actualDurationMinutes = attempt.started_at && attempt.ends_at
    ? Math.round((new Date(attempt.ends_at).getTime() - new Date(attempt.started_at).getTime()) / 60000)
    : assessment.duration_minutes
  return {
    attemptId: attempt.id, status: attempt.status,
    startedAt: attempt.started_at, finishedAt: attempt.finished_at,
    assessment: { id: assessment.id, title: assessment.title, durationMinutes: actualDurationMinutes, orgName: assessment.Organisation ? assessment.Organisation.name : null },
    totalScore, totalMarks, questions: questionsData,
  }
}

async function getCandidateResults(assessmentId, userId, orgId) {
  const assessment = await Assessment.findOne({ where: { id: assessmentId, org_id: orgId } })
  if (!assessment) return null
  const attempt = await Attempt.findOne({ where: { user_id: userId, assessment_id: assessmentId } })
  if (!attempt) return null
  const candidate = await User.findByPk(userId, { attributes: ["id", "name", "email"] })
  const { questionsData, totalScore, totalMarks } = await getDetailedQuestions(assessmentId, userId, null, true)
  return {
    candidate: candidate ? candidate.toJSON() : null,
    attemptId: attempt.id, status: attempt.status,
    startedAt: attempt.started_at, finishedAt: attempt.finished_at,
    totalScore, totalMarks, questions: questionsData,
  }
}




async function getAssessmentInfoForCandidate(assessmentId, userId, email) {
  const { Assessment, Invitation, AssessmentQuestion, Question } = require("../models")
  const assessment = await Assessment.findByPk(assessmentId)
  if (!assessment) return { error: "Assessment not found" }
  const invitation = await Invitation.findOne({ where: { assessment_id: assessmentId, email } })
  if (!invitation) return { error: "You are not invited to this assessment" }
  const questions = await AssessmentQuestion.findAll({
    where: { assessment_id: assessmentId },
    include: [{ model: Question, attributes: ["id", "title", "difficulty"] }],
    order: [["position", "ASC"]]
  })
  const attempt = await require("../models").Attempt.findOne({ where: { assessment_id: assessmentId, user_id: userId } })
  const langs = [...new Set(questions.map(q => q.Question?.language).filter(Boolean))]
  return {
    assessment: {
      id: assessment.id, title: assessment.title, description: assessment.description,
      durationMinutes: assessment.duration_minutes, windowStart: assessment.window_start,
      windowEnd: assessment.window_end, scheduleMode: assessment.schedule_mode, status: assessment.status,
      clipboardRestricted: assessment.clipboard_restricted,
      tabSwitchDetection: assessment.tab_switch_detection,
      orgName: null,
    },
    questionCount: questions.length,
    totalMarks: questions.reduce((sum, q) => sum + q.marks, 0),
    languages: langs.length > 0 ? langs : ["python", "javascript", "cpp", "java"],
    alreadyStarted: !!attempt,
    attemptStatus: attempt ? attempt.status : null,
    questions: questions.map(q => ({ id: q.Question.id, title: q.Question.title, difficulty: q.Question.difficulty, marks: q.marks, position: q.position }))
  }
}

module.exports = { findBestSubmission, formatCaseResult, formatSubmission, formatSubmissionAdmin, getDetailedQuestions, getAssessmentResults, getMyAttempts, getMyAssessmentResults, getCandidateResults, getAssessmentInfoForCandidate }
