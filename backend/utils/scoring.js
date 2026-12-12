// Scoring: best submission per question, score = (passed/total) * marks
function calculateScore(submissions, questions) {
  let totalScore = 0
  const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 0), 0)

  const questionScores = questions.map(q => {
    const qSubs = submissions.filter(s => s.question_id === (q.question_id || q.id))
    const best = qSubs.sort((a, b) => (b.score_fraction || 0) - (a.score_fraction || 0))[0]
    const score = best ? Math.round((best.score_fraction || 0) * q.marks * 100) / 100 : 0
    totalScore += score
    return { questionId: q.question_id || q.id, marks: q.marks, score, bestSubmission: best || null }
  })

  return { totalScore: Math.round(totalScore * 100) / 100, totalMarks, questionScores }
}

function findBestSubmission(submissions, questionId) {
  return submissions
    .filter(s => s.question_id === questionId)
    .sort((a, b) => (b.score_fraction || 0) - (a.score_fraction || 0))[0] || null
}

module.exports = { calculateScore, findBestSubmission }
