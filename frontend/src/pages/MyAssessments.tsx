import { useEffect, useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { getMyInvitations, getMyAttempts, getMyOrgs, getOrgAssessments } from "../services/api"
import { useAuth } from "../context/AuthContext"
import { effectiveDurationMinutes } from "../utils/formatters"

function Countdown({ targetTime }: { targetTime: string }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const diff = new Date(targetTime).getTime() - now.getTime()
  if (diff <= 0) return null

  const hours = Math.floor(diff / 3600000)
  const mins = Math.floor((diff % 3600000) / 60000)
  const secs = Math.floor((diff % 60000) / 1000)

  if (hours > 0) return <span>Starts in {hours}h {mins}m</span>
  if (mins > 0) return <span>Starts in {mins}m {secs}s</span>
  return <span>Starts in {secs}s</span>
}

// For an invitation the student has already started, show the duration actually honored for
// THEIR attempt (frozen started_at/ends_at), not the assessment's current duration_minutes -
// an owner edit after they started must not retroactively relabel their in-progress exam.
function displayDurationMinutes(inv: any): number {
  if (inv.myAttempt && inv.myAttempt.startedAt && inv.myAttempt.endsAt) {
    return Math.round((new Date(inv.myAttempt.endsAt).getTime() - new Date(inv.myAttempt.startedAt).getTime()) / 60000)
  }
  // Not started yet - fall back to the assessment's effective duration (handles Fixed Window
  // mode, where duration_minutes is just an unused default and the real length is the window).
  return effectiveDurationMinutes(inv.Assessment)
}

export default function MyAssessments() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [invitations, setInvitations] = useState<any[]>([])
  const [attempts, setAttempts] = useState<any[]>([])
  const [orgs, setOrgs] = useState<any[]>([])
  const [createdAssessments, setCreatedAssessments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("all")
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    if (!user) { navigate("/login"); return }
    Promise.all([
      getMyInvitations().then(setInvitations).catch(() => []),
      getMyAttempts().then(setAttempts).catch(() => []),
      getMyOrgs().then(async (orgList) => {
        setOrgs(orgList)
        const authorOrgs = orgList.filter((o: any) => o.role === "owner" || o.role === "author")
        const allCreated: any[] = []
        for (const org of authorOrgs) {
          try {
            const assessments = await getOrgAssessments(org.id)
            assessments.forEach((a: any) => allCreated.push({ ...a, orgName: org.name, orgId: org.id }))
          } catch {}
        }
        setCreatedAssessments(allCreated)
      }).catch(() => [])
    ]).finally(() => setLoading(false))
  }, [user])

  // Update "now" every second for live countdown + auto button switch
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  if (!user) return null
  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><div className="text-gray-400">Loading assessments...</div></div>

  const canCreateOrgs = orgs.filter((o: any) => o.role === "owner" || o.role === "author")
  const finishedAttempts = attempts.filter((a: any) => a.status === "finished")
  const upcoming: any[] = []
  const missed: any[] = []

  invitations.forEach((inv: any) => {
    const a = inv.Assessment
    if (!a) return
    const myAttempt = attempts.find((att: any) => att.assessment.id === a.id)
    if (myAttempt && myAttempt.status === "finished") return
    const windowClosed = a.window_end && now > new Date(a.window_end)
    if (inv.status === "started") {
      // already in progress - keep showing it so the student can Continue, even past window_end
      if (a.status === "published") upcoming.push(inv)
      return
    }
    if (windowClosed) { if (inv.status === "pending") missed.push(inv) }
    else { if (a.status === "published") upcoming.push(inv) }
  })

  const statusStyle: Record<string, string> = { draft: "bg-yellow-100 text-yellow-700", published: "bg-green-100 text-green-700", closed: "bg-red-100 text-red-700" }

  const filterOptions = [
    { key: "all", label: "All" },
    { key: "upcoming", label: "Upcoming", count: upcoming.length },
    { key: "completed", label: "Completed", count: finishedAttempts.length },
    { key: "missed", label: "Missed", count: missed.length },
  ]
  if (canCreateOrgs.length > 0) filterOptions.push({ key: "created", label: "Created by me", count: createdAssessments.length })

  const showUpcoming = filter === "all" || filter === "upcoming"
  const showCompleted = filter === "all" || filter === "completed"
  const showMissed = filter === "all" || filter === "missed"
  const showCreated = filter === "created"

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Assessments</h1>
            <p className="text-gray-500 text-sm mt-1">View and take your assigned assessments</p>
          </div>
          {canCreateOrgs.length > 0 && (
            <div className="relative group">
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">+ Create Assessment</button>
              <div className="absolute right-0 top-full bg-white border border-gray-200 rounded-xl shadow-xl py-2 min-w-[200px] hidden group-hover:block z-10">
                {canCreateOrgs.map((o: any) => (
                  <Link key={o.id} to={`/org/${o.id}/assessments/new`} className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition">{o.name}</Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2 mb-6 flex-wrap">
          {filterOptions.map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${filter === f.key ? "bg-blue-600 text-white shadow-sm" : "bg-white text-gray-600 border border-gray-200 hover:border-blue-300"}`}>
              {f.label} {f.count !== undefined && <span className="ml-1 opacity-70">({f.count})</span>}
            </button>
          ))}
        </div>

        {showUpcoming && upcoming.length > 0 && (
          <div className="mb-8">
            {filter === "all" && <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Upcoming & Active</h2>}
            {upcoming.map((inv: any) => {
              const a = inv.Assessment
              const windowOpen = !a.window_start || now >= new Date(a.window_start)
              const isStarted = inv.status === "started"
              return (
                <div key={inv.id} className="bg-white border border-gray-200 rounded-xl p-5 mb-3 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-gray-900">{a.title}</p>
                      <div className="flex gap-4 mt-2 text-xs text-gray-400">
                        <span className="flex items-center gap-1"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>{displayDurationMinutes(inv)} min</span>
                        {a.window_end && <span>Closes: {new Date(a.window_end).toLocaleString()}</span>}
                      </div>
                    </div>
                    {!windowOpen ? (
                      <div className="text-right">
                        <span className="text-xs bg-yellow-50 text-yellow-600 border border-yellow-200 px-3 py-1.5 rounded-lg block font-medium">
                          <Countdown targetTime={a.window_start} />
                        </span>
                      </div>
                    ) : isStarted ? (
                      <Link to={`/assessment/${a.id}`} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition">Continue</Link>
                    ) : (
                      <Link to={`/assessment/${a.id}`} className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition">Start</Link>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {showCompleted && (
          <div className="mb-8">
            {filter === "all" && finishedAttempts.length > 0 && <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Completed</h2>}
            {finishedAttempts.length === 0 && filter === "completed" && <div className="bg-white border border-gray-200 rounded-xl p-8 text-center"><p className="text-gray-400 text-sm">No completed assessments yet.</p></div>}
            {finishedAttempts.map((att: any) => (
              <Link to={`/my-assessments/${att.assessment.id}/results`} key={att.attemptId} className="block bg-white border border-gray-200 rounded-xl p-5 mb-3 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-900">{att.assessment.title}</p>
                    {att.assessment.orgName && <p className="text-xs text-blue-600 mt-0.5">{att.assessment.orgName}</p>}
                    <div className="flex gap-4 mt-2 text-xs text-gray-400">
                      <span>{att.assessment.durationMinutes} min</span>
                      <span>Finished: {new Date(att.finishedAt).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    {att.assessment.resultsReleased ? (
                      <p className="text-xl font-bold text-gray-900">{att.totalScore}<span className="text-gray-400 text-sm font-normal"> / {att.totalMarks}</span></p>
                    ) : (
                      <p className="text-sm text-gray-400">Results not released</p>
                    )}
                    <span className="text-xs bg-green-50 text-green-600 border border-green-200 px-2 py-0.5 rounded-lg font-medium">Completed</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {showMissed && missed.length > 0 && (
          <div className="mb-8">
            {filter === "all" && <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Missed</h2>}
            {missed.map((inv: any) => {
              const a = inv.Assessment
              return (
                <div key={inv.id} className="bg-white border border-gray-200 rounded-xl p-5 mb-3 opacity-60">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-gray-600">{a.title}</p>
                      <div className="flex gap-4 mt-2 text-xs text-gray-400">
                        <span>{effectiveDurationMinutes(a)} min</span>
                        {a.window_end && <span>Closed: {new Date(a.window_end).toLocaleString()}</span>}
                      </div>
                    </div>
                    <span className="text-xs bg-gray-100 text-gray-500 px-3 py-1.5 rounded-lg font-medium">Missed</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {showCreated && (
          <div className="mb-8">
            {createdAssessments.length === 0 && <div className="bg-white border border-gray-200 rounded-xl p-8 text-center"><p className="text-gray-400 text-sm">No assessments created yet.</p></div>}
            {createdAssessments.map((a: any) => (
              <Link key={a.id} to={`/org/${a.orgId}/assessments/${a.id}`} className="block bg-white border border-gray-200 rounded-xl p-5 mb-3 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-900">{a.title}</p>
                    <p className="text-xs text-blue-600 mt-0.5">{a.orgName}</p>
                    <div className="flex gap-4 mt-2 text-xs text-gray-400">
                      <span>{effectiveDurationMinutes(a)} min</span>
                      {a.window_start && <span>Opens: {new Date(a.window_start).toLocaleString()}</span>}
                    </div>
                  </div>
                  <span className={`text-xs font-semibold px-3 py-1.5 rounded-lg ${statusStyle[a.status] || ""}`}>{a.status}</span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {filter === "all" && upcoming.length === 0 && finishedAttempts.length === 0 && missed.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
            <p className="text-gray-400">No assessments assigned to you yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}
