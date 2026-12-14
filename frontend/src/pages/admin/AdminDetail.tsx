import { getAdminAssessmentDetail } from "../../services/api"
import { effectiveDurationMinutes } from "../../utils/formatters"

interface Props {
  detail: any
  detailType: string
  onClose: () => void
  onShowAssessment: (detail: any) => void
}

export default function AdminDetail({ detail, detailType, onClose, onShowAssessment }: Props) {
  async function showAssessment(id: string) {
    try { onShowAssessment(await getAdminAssessmentDetail(id)) } catch {}
  }

  return (
    <div className="bg-white border border-blue-200 rounded-xl p-6 mb-6 shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold">{detailType === "user" ? detail.name : detailType === "org" ? detail.name : detail.title}</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-sm">Close</button>
      </div>

      {detailType === "user" && (
        <div>
          <p className="text-sm text-gray-600 mb-3">{detail.email} · {detail.is_admin ? "Admin" : "User"} · {detail.status || "active"}</p>
          <h3 className="text-sm font-semibold mb-2">Organisations ({detail.orgs?.length || 0})</h3>
          {detail.orgs?.map((o: any) => <p key={o.id} className="text-sm text-gray-700 ml-2">• {o.name} ({o.role})</p>)}
          <h3 className="text-sm font-semibold mt-3 mb-2">Assessment Attempts ({detail.attempts?.length || 0})</h3>
          {detail.attempts?.map((a: any) => (
            <p key={a.id} className="text-sm text-gray-700 ml-2">• {a.Assessment?.title || "Unknown"} — {a.status} · {new Date(a.started_at).toLocaleString()}</p>
          ))}
          <h3 className="text-sm font-semibold mt-3 mb-2">Recent Submissions ({detail.submissions?.length || 0})</h3>
          {detail.submissions?.slice(0, 10).map((s: any) => (
            <p key={s.id} className="text-sm text-gray-700 ml-2">• {s.Question?.title || "Unknown"} — {s.language} · {s.status} · {s.passed_count}/{s.total_count}</p>
          ))}
        </div>
      )}

      {detailType === "org" && (
        <div>
          <p className="text-sm text-gray-600 mb-3">Status: {detail.status}</p>
          <h3 className="text-sm font-semibold mb-2">Members ({detail.members?.length || 0})</h3>
          {detail.members?.map((m: any) => <p key={m.id} className="text-sm text-gray-700 ml-2">• {m.name} ({m.email}) — {m.role}</p>)}
          <h3 className="text-sm font-semibold mt-3 mb-2">Questions ({detail.questions?.length || 0})</h3>
          {detail.questions?.map((q: any) => <p key={q.id} className="text-sm text-gray-700 ml-2">• {q.title} — {q.difficulty} · {q.status}</p>)}
          <h3 className="text-sm font-semibold mt-3 mb-2">Assessments ({detail.assessments?.length || 0})</h3>
          {detail.assessments?.map((a: any) => (
            <p key={a.id} className="text-sm text-gray-700 ml-2 cursor-pointer hover:text-blue-600" onClick={() => showAssessment(a.id)}>• {a.title} — {a.status}</p>
          ))}
        </div>
      )}

      {detailType === "assessment" && (
        <div>
          <p className="text-sm text-gray-600 mb-1">Org: {detail.Organisation?.name} · Created by: {detail.Creator?.name}</p>
          <p className="text-sm text-gray-600 mb-3">Status: {detail.status} · Duration: {effectiveDurationMinutes(detail)}min · Total marks: {detail.totalMarks}</p>
          <h3 className="text-sm font-semibold mb-2">Questions ({detail.questions?.length || 0})</h3>
          {detail.questions?.map((q: any) => <p key={q.id} className="text-sm text-gray-700 ml-2">• {q.Question?.title} — {q.marks} marks</p>)}
          <h3 className="text-sm font-semibold mt-3 mb-2">Results ({detail.results?.length || 0})</h3>
          {detail.results?.map((r: any) => (
            <div key={r.user.id} className="ml-2 border-b py-2">
              <p className="text-sm font-medium">{r.user.name} ({r.user.email})</p>
              <p className="text-xs text-gray-500">Score: {r.totalScore}/{detail.totalMarks} · Status: {r.status} · Submissions: {r.submissionCount}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
