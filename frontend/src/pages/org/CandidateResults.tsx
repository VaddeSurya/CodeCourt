import { useEffect, useState } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { getCandidateResults, getIntegrityEvents, getUserDrafts } from "../../services/api"
import { useAuth } from "../../context/AuthContext"

export default function CandidateResults() {
  const { orgId, assessmentId, userId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [expandedQ, setExpandedQ] = useState<string | null>(null)
  const [expandedSub, setExpandedSub] = useState<string | null>(null)
  const [events, setEvents] = useState<any[]>([])
  const [drafts, setDrafts] = useState<any[]>([])

  useEffect(() => {
    if (!user) { navigate("/login"); return }
    if (!orgId || !assessmentId || !userId) return
    getCandidateResults(orgId, assessmentId, userId)
      .then(setData)
      .catch(() => navigate(`/org/${orgId}/assessments/${assessmentId}`))
      .finally(() => setLoading(false))
    if (orgId && assessmentId && userId) getIntegrityEvents(assessmentId, userId).then(setEvents).catch(() => [])
    if (assessmentId && userId) getUserDrafts(assessmentId, userId).then(setDrafts).catch(() => [])
  }, [orgId, assessmentId, userId, user])

  if (!user) return null
  if (loading) return <p className="p-6 text-center text-gray-400">Loading...</p>
  if (!data) return <p className="p-6 text-center text-gray-400">Results not found.</p>

  const scorePercent = data.totalMarks > 0 ? Math.round((data.totalScore / data.totalMarks) * 100) : 0
  const scoreColor = scorePercent >= 70 ? "text-green-600" : scorePercent >= 40 ? "text-yellow-600" : "text-red-600"
  const verdictStyle: Record<string, string> = {
    accepted: "bg-green-100 text-green-700", wrong_answer: "bg-red-100 text-red-700",
    compile_error: "bg-orange-100 text-orange-700", runtime_error: "bg-orange-100 text-orange-700",
    time_limit_exceeded: "bg-yellow-100 text-yellow-700"
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-6">
      <Link to={`/org/${orgId}/assessments/${assessmentId}`} className="text-gray-500 hover:text-blue-600 text-sm">← Back to Assessment</Link>

      <div className="mt-4 mb-6 border rounded-lg p-5 bg-white">
        <div className="flex justify-between items-start">
          <div>
            {data.candidate && (
              <div className="mb-2">
                <h1 className="text-2xl font-bold text-gray-800">{data.candidate.name}</h1>
                <p className="text-sm text-gray-400">{data.candidate.email}</p>
              </div>
            )}
            <div className="flex gap-4 text-xs text-gray-400">
              <span>Started: {new Date(data.startedAt).toLocaleString()}</span>
              {data.finishedAt && <span>Finished: {new Date(data.finishedAt).toLocaleString()}</span>}
              <span className={`px-2 py-0.5 rounded ${data.status === "finished" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>{data.status}</span>
            </div>
          </div>
          <div className="text-right">
            <p className={`text-3xl font-bold ${scoreColor}`}>{data.totalScore} / {data.totalMarks}</p>
            <p className={`text-sm font-medium ${scoreColor}`}>{scorePercent}%</p>
          </div>
        </div>
      </div>

      {events.length > 0 && <div className="mb-6 border rounded-lg p-4 bg-white">
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Integrity Events ({events.length})</h2>
        <div className="max-h-48 overflow-y-auto">
          {events.map((e: any) => (
            <div key={e.id} className={"flex items-center gap-3 py-2 border-b last:border-0 text-sm " + (e.event_type === "tab_left" ? "text-red-600" : e.event_type === "tab_returned" ? "text-green-600" : "text-orange-600")}>
              <span className="text-xs text-gray-400 w-36 shrink-0">{new Date(e.created_at).toLocaleString()}</span>
              <span className={"text-xs px-2 py-0.5 rounded " + (e.event_type === "tab_left" ? "bg-red-100" : e.event_type === "tab_returned" ? "bg-green-100" : "bg-orange-100")}>{e.event_type.replace("_", " ")}</span>
              {e.question_title && <span className="text-xs text-gray-500">on Q{(e.question_index || 0) + 1}. {e.question_title}</span>}
              {e.details && <span className="text-xs text-gray-400">({e.details})</span>}
            </div>
          ))}
        </div>
      </div>}

      
      {drafts.length > 0 && <div className="mb-6 border rounded-lg p-4 bg-white">
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Saved Drafts (unsubmitted code)</h2>
        {drafts.map((d: any) => (
          <div key={d.questionId + d.language} className="mb-2 border rounded p-3">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium">Question: {d.questionId.slice(0,8)}... ({d.language})</span>
              <span className="text-xs text-gray-400">Saved: {new Date(d.savedAt).toLocaleString()}</span>
            </div>
            <pre className="bg-gray-900 text-green-300 text-xs p-2 rounded max-h-32 overflow-y-auto">{d.code}</pre>
          </div>
        ))}
      </div>}

      <h2 className="text-lg font-semibold text-gray-700 mb-3">Questions ({data.questions.length})</h2>

      {data.questions.map((q: any) => {
        const isExpanded = expandedQ === q.questionId
        const qPercent = q.marks > 0 ? Math.round((q.earnedMarks / q.marks) * 100) : 0
        const qColor = qPercent === 100 ? "text-green-600" : qPercent > 0 ? "text-yellow-600" : "text-red-500"

        return (
          <div key={q.questionId} className="border rounded-lg mb-3 overflow-hidden">
            <button onClick={() => setExpandedQ(isExpanded ? null : q.questionId)}
              className="w-full p-4 flex justify-between items-center hover:bg-gray-50 transition-colors text-left">
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-400 font-mono">Q{q.position}</span>
                <span className="font-medium text-gray-800">{q.title}</span>
                {q.difficulty && (
                  <span className={`text-xs px-2 py-0.5 rounded ${q.difficulty === "easy" ? "bg-green-100 text-green-700" : q.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{q.difficulty}</span>
                )}
                <span className="text-xs text-gray-400">{q.submissionCount} submission{q.submissionCount !== 1 ? "s" : ""}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-bold ${qColor}`}>{q.earnedMarks} / {q.marks}</span>
                <span className="text-gray-400 text-sm">{isExpanded ? "▲" : "▼"}</span>
              </div>
            </button>

            {isExpanded && (
              <div className="border-t px-4 py-3 bg-gray-50">
                {q.submissions.length === 0 && <p className="text-gray-400 text-sm py-2">No submissions.</p>}
                {q.submissions.map((sub: any) => {
                  const subExpanded = expandedSub === sub.id
                  return (
                    <div key={sub.id} className="border rounded-lg mb-2 bg-white overflow-hidden">
                      <button onClick={() => setExpandedSub(subExpanded ? null : sub.id)}
                        className="w-full p-3 flex justify-between items-center hover:bg-gray-50 text-left">
                        <div className="flex items-center gap-3">
                          {sub.isBest && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-medium">★ Best</span>}
                          <span className={`text-xs px-2 py-0.5 rounded ${verdictStyle[sub.verdict] || "bg-gray-100 text-gray-600"}`}>{sub.verdict || sub.status}</span>
                          <span className="text-xs text-gray-500">{sub.language}</span>
                          <span className="text-xs text-gray-400">{sub.passedCount}/{sub.totalCount} passed</span>
                          <span className="text-xs font-medium text-gray-700">{sub.score} marks</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">{new Date(sub.submittedAt).toLocaleString()}</span>
                          <span className="text-gray-400 text-xs">{subExpanded ? "▲" : "▼"}</span>
                        </div>
                      </button>

                      {subExpanded && (
                        <div className="border-t p-3">
                          <p className="text-xs font-semibold text-gray-500 mb-1">Code ({sub.language})</p>
                          <pre className="bg-gray-900 text-green-300 text-xs p-3 rounded overflow-x-auto max-h-64 overflow-y-auto mb-3">{sub.code}</pre>

                          <p className="text-xs font-semibold text-gray-500 mb-2">Test Cases ({sub.passedCount}/{sub.totalCount} passed)</p>
                          <div className="grid gap-2">
                            {sub.caseResults.map((cr: any) => (
                              <div key={cr.caseId} className={`border rounded p-2 text-xs ${cr.status === "passed" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
                                <div className="flex justify-between items-center mb-1">
                                  <div className="flex items-center gap-2">
                                    <span className={`font-medium ${cr.status === "passed" ? "text-green-700" : "text-red-700"}`}>
                                      {cr.status === "passed" ? "✓" : "✗"} Case {cr.position}
                                    </span>
                                    {cr.hidden && <span className="bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded text-[10px]">Hidden</span>}
                                  </div>
                                  {cr.timeMs != null && <span className="text-gray-400">{cr.timeMs}ms</span>}
                                </div>
                                <div className="grid grid-cols-3 gap-2 mt-1">
                                  <div>
                                    <p className="text-gray-500 mb-0.5">Input</p>
                                    <pre className="bg-white border rounded p-1.5 whitespace-pre-wrap break-all">{cr.input || "(empty)"}</pre>
                                  </div>
                                  <div>
                                    <p className="text-gray-500 mb-0.5">Expected</p>
                                    <pre className="bg-white border rounded p-1.5 whitespace-pre-wrap break-all">{cr.expectedOutput || "(empty)"}</pre>
                                  </div>
                                  <div>
                                    <p className="text-gray-500 mb-0.5">Output</p>
                                    <pre className="bg-white border rounded p-1.5 whitespace-pre-wrap break-all">{cr.stdout || "(empty)"}</pre>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
