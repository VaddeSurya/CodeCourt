import { useEffect, useState } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { getOrg, getOrgMembers, getOrgQuestions, getOrgAssessments, inviteMember, removeMember, updateMemberRole } from "../../services/api"
import { useAuth } from "../../context/AuthContext"
import { effectiveDurationMinutes } from "../../utils/formatters"

export default function OrgDashboard() {
  const { orgId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [org, setOrg] = useState<any>(null)
  const [members, setMembers] = useState<any[]>([])
  const [questions, setQuestions] = useState<any[]>([])
  const [assessments, setAssessments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"questions" | "assessments" | "members">("assessments")
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("author")
  const [inviteError, setInviteError] = useState("")
  const [inviting, setInviting] = useState(false)

  useEffect(() => {
    if (!user) { navigate("/login"); return }
    if (!orgId) return
    Promise.all([getOrg(orgId), getOrgMembers(orgId), getOrgQuestions(orgId), getOrgAssessments(orgId)])
      .then(([o, m, q, a]) => { setOrg(o); setMembers(m); setQuestions(q); setAssessments(a) })
      .catch(() => navigate("/orgs"))
      .finally(() => setLoading(false))
  }, [orgId, user])

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!orgId || !inviteEmail.trim()) return
    setInviting(true); setInviteError("")
    try {
      await inviteMember(orgId, inviteEmail.trim(), inviteRole)
      setMembers(await getOrgMembers(orgId))
      setInviteEmail("")
    } catch (err: any) { setInviteError(err.response?.data?.error || "Failed to invite") }
    setInviting(false)
  }

  async function handleRemove(userId: string) {
    if (!orgId) return
    try { await removeMember(orgId, userId); setMembers(members.filter(m => m.id !== userId)) } catch {}
  }

  async function handleRoleChange(userId: string, newRole: string) {
    if (!orgId) return
    try { await updateMemberRole(orgId, userId, newRole); setMembers(members.map(m => m.id === userId ? { ...m, role: newRole } : m)) } catch {}
  }

  if (!user) return null
  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><div className="text-gray-400">Loading...</div></div>
  if (!org) return <p className="p-6">Organisation not found</p>

  const isOwner = org.role === "owner"
  const isAuthor = org.role === "owner" || org.role === "author"
  const roleStyle: Record<string, string> = { owner: "bg-purple-50 text-purple-700 border-purple-200", author: "bg-blue-50 text-blue-700 border-blue-200", reviewer: "bg-gray-100 text-gray-600 border-gray-200" }
  const statusStyle: Record<string, string> = { draft: "bg-yellow-50 text-yellow-700 border-yellow-200", published: "bg-green-50 text-green-700 border-green-200", closed: "bg-red-50 text-red-700 border-red-200" }
  const diffStyle: Record<string, string> = { easy: "bg-green-50 text-green-700", medium: "bg-yellow-50 text-yellow-700", hard: "bg-red-50 text-red-700" }

  const tabs = [
    { key: "questions", label: "Question Bank", count: questions.length },
    { key: "assessments", label: "Assessments", count: assessments.length },
    { key: "members", label: "Members", count: members.length }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <Link to="/orgs" className="text-gray-400 hover:text-blue-600 text-sm transition">← Back to organisations</Link>
          <div className="flex items-center gap-4 mt-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold ${org.role === "owner" ? "bg-purple-100 text-purple-600" : org.role === "author" ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-500"}`}>
              {org.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{org.name}</h1>
              <div className="flex items-center gap-3 mt-1">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${roleStyle[org.role]}`}>{org.role}</span>
                <span className="text-xs text-gray-400">{members.length} members</span>
                <span className="text-xs text-gray-400">{questions.length} questions</span>
                <span className="text-xs text-gray-400">{assessments.length} assessments</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6">
        <div className="flex border-b bg-white -mx-6 px-6">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key as any)}
              className={`px-5 py-3.5 text-sm font-medium transition ${activeTab === t.key ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"}`}>
              {t.label} <span className="ml-1 text-xs text-gray-400">({t.count})</span>
            </button>
          ))}
        </div>

        <div className="py-6">
          {activeTab === "questions" && (
            <div>
              {isAuthor && (
                <div className="mb-5">
                  <Link to={`/org/${orgId}/questions/new`}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition inline-block">+ New Question</Link>
                </div>
              )}
              {questions.length === 0 && <div className="bg-white border border-gray-200 rounded-xl p-12 text-center"><p className="text-gray-400">No questions yet. Create your first question.</p></div>}
              {questions.map((q: any) => (
                <Link key={q.id} to={`/org/${orgId}/questions/${q.id}`}
                  className="block bg-white border border-gray-200 rounded-xl p-4 mb-3 hover:shadow-md hover:border-blue-200 transition-all">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-900">{q.title}</p>
                      <div className="flex gap-2 mt-2">
                        <span className={`text-xs px-2 py-0.5 rounded-lg border ${statusStyle[q.status] || ""}`}>{q.status}</span>
                        <span className="text-xs text-gray-400">v{q.version}</span>
                        {(q.tags || []).map((tag: string) => <span key={tag} className="text-xs bg-gray-50 text-gray-500 px-2 py-0.5 rounded-lg capitalize">{tag}</span>)}
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${diffStyle[q.difficulty]}`}>{q.difficulty}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {activeTab === "assessments" && (
            <div>
              {isAuthor && (
                <div className="mb-5">
                  <Link to={`/org/${orgId}/assessments/new`}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition inline-block">+ New Assessment</Link>
                </div>
              )}
              {assessments.length === 0 && <div className="bg-white border border-gray-200 rounded-xl p-12 text-center"><p className="text-gray-400">No assessments yet. Create your first assessment.</p></div>}
              {assessments.map((a: any) => (
                <Link key={a.id} to={`/org/${orgId}/assessments/${a.id}`}
                  className="block bg-white border border-gray-200 rounded-xl p-4 mb-3 hover:shadow-md hover:border-blue-200 transition-all">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-900">{a.title}</p>
                      <div className="flex gap-3 mt-2 text-xs text-gray-400">
                        <span className="flex items-center gap-1"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>{effectiveDurationMinutes(a)} min</span>
                        {a.window_start && <span>Opens: {new Date(a.window_start).toLocaleString()}</span>}
                        {a.window_end && <span>Closes: {new Date(a.window_end).toLocaleString()}</span>}
                      </div>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${statusStyle[a.status] || ""}`}>{a.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {activeTab === "members" && (
            <div>
              {isOwner && (
                <form onSubmit={handleInvite} className="bg-white border border-gray-200 rounded-xl p-5 mb-6 shadow-sm">
                  <p className="text-sm font-semibold text-gray-800 mb-3">Invite a member</p>
                  <div className="flex gap-3">
                    <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="Email address"
                      className="flex-1 border border-gray-300 px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <select value={inviteRole} onChange={e => setInviteRole(e.target.value)}
                      className="border border-gray-300 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="author">Author</option>
                      <option value="reviewer">Reviewer</option>
                    </select>
                    <button type="submit" disabled={inviting}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition">
                      {inviting ? "Inviting..." : "Invite"}
                    </button>
                  </div>
                  {inviteError && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 rounded-lg mt-3">{inviteError}</div>}
                </form>
              )}
              <div className="grid gap-2">
                {members.map((m: any) => (
                  <div key={m.id} className="bg-white border border-gray-200 rounded-xl p-4 flex justify-between items-center hover:border-gray-300 transition">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${m.role === "owner" ? "bg-purple-100 text-purple-600" : m.role === "author" ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-500"}`}>
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{m.name}</p>
                        <p className="text-xs text-gray-400">{m.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {isOwner && m.role !== "owner" ? (
                        <select value={m.role} onChange={e => handleRoleChange(m.id, e.target.value)}
                          className="border border-gray-300 px-2 py-1 rounded-lg text-sm focus:outline-none">
                          <option value="author">Author</option>
                          <option value="reviewer">Reviewer</option>
                        </select>
                      ) : <span className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${roleStyle[m.role]}`}>{m.role}</span>}
                      {isOwner && m.role !== "owner" && (
                        <button onClick={() => handleRemove(m.id)} className="text-red-400 hover:text-red-600 text-xs transition">Remove</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
