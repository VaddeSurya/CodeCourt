import { Link } from "react-router-dom"

interface Submission {
  id: string
  question_id: string
  verdict: string
  language: string
  received_at: string
  Question?: { title: string }
}

export default function RecentActivity({ submissions }: { submissions: Submission[] }) {
  if (submissions.length === 0) return null

  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">Recent Activity</h3>
      <div className="grid grid-cols-5 gap-3">
        {submissions.slice(0, 5).map((s) => {
          const isAccepted = s.verdict === "accepted"
          return (
            <Link key={s.id} to={`/problem/${s.question_id}`}
              className={`border rounded-lg p-4 text-sm hover:shadow-md transition-shadow ${
                isAccepted ? "border-green-200 bg-green-50 hover:border-green-300" : "border-red-200 bg-red-50 hover:border-red-300"
              }`}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-lg ${isAccepted ? "text-green-500" : "text-red-400"}`}>
                  {isAccepted ? "✓" : "✗"}
                </span>
                <span className="font-medium text-gray-800 truncate">{s.Question?.title || "Problem"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-gray-400">{s.language}</span>
                <span className="text-xs text-gray-400">{new Date(s.received_at).toLocaleDateString()}</span>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
