import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { getMyAssessmentResults } from "../services/api"

interface Props {
  attempt?: any
  questions: any[]
  submittedResults: Record<number, any>
  assessmentId?: string
}

export default function AssessmentFinished({ attempt, questions, submittedResults, assessmentId }: Props) {
  const [released, setReleased] = useState(false)
  const [results, setResults] = useState<any>(null)

  useEffect(() => {
    if (!assessmentId) return
    getMyAssessmentResults(assessmentId)
      .then(data => {
        if (data && !data.pending) {
          setReleased(true)
          setResults(data)
        }
      })
      .catch(() => {})
  }, [assessmentId])

  const totalMarks = released && results ? results.totalMarks : questions.reduce((sum: number, q: any) => sum + (q.marks || 0), 0)

  // Build question list from local state (just submission status, no scores)
  const questionStatus = questions.map((q: any, i: number) => {
    const sub = submittedResults[i]
    const wasSubmitted = !!sub
    const passed = sub?.passedCount || sub?.passed_count || 0
    const total = sub?.totalCount || sub?.total_count || 0
    return {
      index: i,
      title: q.Question?.title || q.title || "Question " + (i + 1),
      marks: q.marks || 0,
      wasSubmitted, passed, total,
    }
  })

  // If released, use API results for scores
  const releasedQuestions = released && results?.questions ? results.questions.map((q: any, i: number) => ({
    index: i,
    title: q.title || "Question " + (i + 1),
    marks: q.marks || 0,
    wasSubmitted: q.submissionCount > 0,
    passed: q.submissions?.find((s: any) => s.isBest)?.passedCount || 0,
    total: q.submissions?.find((s: any) => s.isBest)?.totalCount || 0,
    score: q.earnedMarks || 0,
  })) : null

  const displayQuestions = releasedQuestions || questionStatus
  const totalScore = released && results ? results.totalScore : null

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-lg w-full mx-4">
        <div className="bg-white border rounded-lg shadow-sm p-6">
          <div className="text-center mb-6">
            <div className="text-4xl mb-3">✅</div>
            <h1 className="text-2xl font-bold text-gray-800">Assessment Complete</h1>
            <p className="text-gray-500 text-sm mt-1">Your attempt has been recorded</p>
          </div>

          {released && totalScore !== null ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-center">
              <p className="text-sm text-blue-600">Score</p>
              <p className="text-3xl font-bold text-blue-700 mt-1">
                {Math.round(totalScore * 100) / 100}
                <span className="text-lg text-blue-400"> / {totalMarks}</span>
              </p>
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6 text-center">
              <p className="text-sm text-gray-500">Scores will be visible once results are released</p>
            </div>
          )}

          <h3 className="text-sm font-semibold text-gray-600 mb-3">Submission Status</h3>
          <div className="space-y-2 mb-6">
            {displayQuestions.map((q: any) => (
              <div key={q.index} className={"border rounded-lg p-3 flex justify-between items-center " + (q.wasSubmitted ? "bg-white" : "bg-red-50 border-red-200")}>
                <div className="flex items-center gap-2">
                  <span className={"text-lg " + (q.wasSubmitted ? "text-green-500" : "text-red-400")}>
                    {q.wasSubmitted ? "✅" : "❌"}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-gray-800">Q{q.index + 1}. {q.title}</p>
                    {q.wasSubmitted ? (
                      <p className="text-xs text-gray-400">{q.passed}/{q.total} cases passed</p>
                    ) : (
                      <p className="text-xs text-red-400">Not submitted</p>
                    )}
                  </div>
                </div>
                {released && q.score !== undefined ? (
                  <span className="text-sm font-semibold text-gray-700">{Math.round(q.score * 100) / 100} / {q.marks}</span>
                ) : (
                  <span className="text-xs text-gray-400">{q.marks} marks</span>
                )}
              </div>
            ))}
          </div>

          <p className="text-xs text-gray-400 text-center mb-4">
            {released ? "Results have been released by the organisation." : "Detailed results will be available once released by the organisation."}
          </p>

          <div className="flex gap-3">
            <Link to="/my-assessments" className="flex-1 text-center bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
              My Assessments
            </Link>
            <Link to="/" className="flex-1 text-center bg-gray-100 text-gray-700 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-200 transition">
              Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
