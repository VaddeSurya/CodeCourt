import { useEffect, useState } from "react"
import { useAuth } from "../context/AuthContext"
import { useNavigate } from "react-router-dom"
import { getAdminStats, getAdminUsers, getAdminOrgs, getAdminAssessments, getAdminSubmissions, getAuditLogs, getAdminPublicQuestions, createAdminPublicQuestion, togglePublicQuestion, getAdminPublicQuestionDetail, updateAdminPublicQuestion } from "../services/api"
import AdminUsers from "./admin/AdminUsers"
import AdminOrgs from "./admin/AdminOrgs"
import AdminDetail from "./admin/AdminDetail"

type Tab = "stats" | "users" | "orgs" | "assessments" | "submissions" | "questions" | "logs"

export default function AdminDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>("stats")
  const [stats, setStats] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [orgs, setOrgs] = useState<any[]>([])
  const [assessments, setAssessments] = useState<any[]>([])
  const [submissions, setSubmissions] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [questions, setQuestions] = useState<any[]>([])
  const [detail, setDetail] = useState<any>(null)
  const [detailType, setDetailType] = useState("")
  const [showCreateQ, setShowCreateQ] = useState(false)
  const [editingQ, setEditingQ] = useState<any>(null)
  const [newQ, setNewQ] = useState({ title: "", statement: "", difficulty: "easy", testCases: [{ input: "", expectedOutput: "", hidden: false }] })
  const [error, setError] = useState("")

  useEffect(() => { if (!user) navigate("/login") }, [user])
  useEffect(() => { loadTab() }, [tab])

  async function loadTab() {
    setDetail(null); setDetailType(""); setError("")
    try {
      if (tab === "stats") setStats(await getAdminStats())
      if (tab === "users") setUsers(await getAdminUsers())
      if (tab === "orgs") setOrgs(await getAdminOrgs())
      if (tab === "assessments") setAssessments(await getAdminAssessments())
      if (tab === "submissions") setSubmissions(await getAdminSubmissions())
      if (tab === "questions") setQuestions(await getAdminPublicQuestions())
      if (tab === "logs") setLogs(await getAuditLogs())
    } catch { setError("Failed to load. Are you an admin?") }
  }

  function showDetail(d: any, type: string) { setDetail(d); setDetailType(type) }

  async function startEditQ(id: string) {
    const q = await getAdminPublicQuestionDetail(id)
    setEditingQ(q)
    setNewQ({ title: q.title, statement: q.statement, difficulty: q.difficulty, testCases: q.testCases.map((tc: any) => ({ input: tc.input, expectedOutput: tc.expected_output, hidden: tc.hidden })) })
    setShowCreateQ(true)
  }

  async function handleSaveQ() {
    const validTcs = newQ.testCases.filter((tc: any) => tc.input.trim() || tc.expectedOutput.trim())
    if (!newQ.title || !newQ.statement) { alert("Title and statement required"); return }
    if (validTcs.length < 2) { alert("At least 2 test cases required"); return }
    if (!validTcs.some((tc: any) => !tc.hidden)) { alert("At least 1 visible test case required"); return }
    if (editingQ) { await updateAdminPublicQuestion(editingQ.id, { ...newQ, testCases: validTcs }) }
    else { await createAdminPublicQuestion({ ...newQ, testCases: validTcs }) }
    setShowCreateQ(false); setEditingQ(null)
    setNewQ({ title: "", statement: "", difficulty: "easy", testCases: [{ input: "", expectedOutput: "", hidden: false }] })
    setQuestions(await getAdminPublicQuestions())
  }

  const tabs = [
    { key: "stats", label: "Overview" }, { key: "users", label: "Users" },
    { key: "orgs", label: "Organisations" }, { key: "assessments", label: "Assessments" },
    { key: "submissions", label: "Submissions" }, { key: "questions", label: "Public Questions" },
    { key: "logs", label: "Audit Log" }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Platform Admin</h1>
          <p className="text-gray-500 text-sm mt-1">Manage users, organisations, assessments, and platform settings</p>
        </div>
        {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}

        <div className="flex border-b mb-6">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key as Tab)}
              className={`px-4 py-3 text-sm font-medium transition ${tab === t.key ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {detail && <AdminDetail detail={detail} detailType={detailType} onClose={() => setDetail(null)} onShowAssessment={(d) => showDetail(d, "assessment")} />}

        {tab === "stats" && stats && (
          <div className="grid grid-cols-4 gap-4">
            {[["Users", stats.totalUsers], ["Orgs", stats.totalOrgs], ["Questions", stats.totalQuestions], ["Assessments", stats.totalAssessments],
              ["Submissions", stats.totalSubmissions], ["Attempts", stats.totalAttempts], ["Failed", stats.failedSubmissions], ["Queued", stats.queuedSubmissions]
            ].map(([label, val]) => (
              <div key={label as string} className="bg-white border border-gray-200 rounded-xl p-5 text-center shadow-sm">
                <p className="text-2xl font-bold text-blue-600">{val}</p>
                <p className="text-xs text-gray-500 mt-1">{label}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "users" && <AdminUsers users={users} onReload={loadTab} onShowDetail={showDetail} />}
        {tab === "orgs" && <AdminOrgs orgs={orgs} onReload={loadTab} onShowDetail={showDetail} />}

        {tab === "assessments" && (
          <table className="w-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
              <th className="px-4 py-3">Title</th><th className="px-4 py-3">Org</th><th className="px-4 py-3">Creator</th>
              <th className="px-4 py-3">Candidates</th><th className="px-4 py-3">Attempts</th><th className="px-4 py-3">Status</th>
            </tr></thead>
            <tbody>{assessments.map((a: any) => (
              <tr key={a.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={async () => { try { const { getAdminAssessmentDetail: gd } = await import("../services/api"); showDetail(await gd(a.id), "assessment") } catch {} }}>
                <td className="px-4 py-3 text-sm text-blue-600">{a.title}</td>
                <td className="px-4 py-3 text-sm">{a.Organisation?.name}</td>
                <td className="px-4 py-3 text-sm">{a.Creator?.name}</td>
                <td className="px-4 py-3 text-sm">{a.candidateCount}</td>
                <td className="px-4 py-3 text-sm">{a.attemptCount}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded ${a.status === "published" ? "bg-green-100 text-green-700" : a.status === "draft" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{a.status}</span></td>
              </tr>
            ))}</tbody>
          </table>
        )}

        {tab === "submissions" && (
          <table className="w-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
              <th className="px-4 py-3">User</th><th className="px-4 py-3">Question</th><th className="px-4 py-3">Language</th>
              <th className="px-4 py-3">Status</th><th className="px-4 py-3">Result</th><th className="px-4 py-3">Time</th>
            </tr></thead>
            <tbody>{submissions.map((s: any) => (
              <tr key={s.id} className="border-t">
                <td className="px-4 py-3 text-sm">{s.User?.name}</td>
                <td className="px-4 py-3 text-sm">{s.Question?.title}</td>
                <td className="px-4 py-3 text-sm">{s.language}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded ${s.status === "accepted" ? "bg-green-100 text-green-700" : s.status === "error" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"}`}>{s.status}</span></td>
                <td className="px-4 py-3 text-sm">{s.passed_count !== null ? `${s.passed_count}/${s.total_count}` : "-"}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{new Date(s.received_at).toLocaleString()}</td>
              </tr>
            ))}</tbody>
          </table>
        )}

        {tab === "questions" && (
          <div>
            <button onClick={() => { setShowCreateQ(!showCreateQ); if (showCreateQ) { setEditingQ(null); setNewQ({ title: "", statement: "", difficulty: "easy", testCases: [{ input: "", expectedOutput: "", hidden: false }] }) } }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm mb-4 hover:bg-blue-700">{showCreateQ ? "Cancel" : "+ Create Public Question"}</button>
            {showCreateQ && (
              <div className="border border-gray-200 rounded-xl p-5 mb-6 bg-white shadow-sm">
                <h3 className="text-sm font-semibold mb-3">{editingQ ? "Edit Question" : "Create New Question"}</h3>
                <input type="text" placeholder="Title" value={newQ.title} onChange={e => setNewQ({...newQ, title: e.target.value})} className="w-full border px-3 py-2 rounded-lg text-sm mb-3" />
                <textarea rows={3} placeholder="Problem statement" value={newQ.statement} onChange={e => setNewQ({...newQ, statement: e.target.value})} className="w-full border px-3 py-2 rounded-lg text-sm mb-3 resize-none" />
                <select value={newQ.difficulty} onChange={e => setNewQ({...newQ, difficulty: e.target.value})} className="border px-3 py-2 rounded-lg text-sm mb-3">
                  <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                </select>
                <h4 className="text-sm font-semibold mt-2 mb-2">Test Cases (min 2, at least 1 visible)</h4>
                {newQ.testCases.map((tc, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2 mb-2">
                    <textarea rows={2} placeholder="Input" value={tc.input} onChange={e => { const tcs = [...newQ.testCases]; tcs[i].input = e.target.value; setNewQ({...newQ, testCases: tcs}) }} className="border px-2 py-1 rounded-lg text-sm font-mono resize-none" />
                    <div className="flex gap-1">
                      <textarea rows={2} placeholder="Expected output" value={tc.expectedOutput} onChange={e => { const tcs = [...newQ.testCases]; tcs[i].expectedOutput = e.target.value; setNewQ({...newQ, testCases: tcs}) }} className="flex-1 border px-2 py-1 rounded-lg text-sm font-mono resize-none" />
                      <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={tc.hidden} onChange={e => { const tcs = [...newQ.testCases]; tcs[i].hidden = e.target.checked; setNewQ({...newQ, testCases: tcs}) }} />Hidden</label>
                    </div>
                  </div>
                ))}
                <button type="button" onClick={() => setNewQ({...newQ, testCases: [...newQ.testCases, { input: "", expectedOutput: "", hidden: false }]})} className="text-blue-600 text-xs mb-3">+ Add test case</button>
                <div><button onClick={handleSaveQ} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">{editingQ ? "Save Changes" : "Create & Publish"}</button></div>
              </div>
            )}
            <table className="w-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
                <th className="px-4 py-3">Title</th><th className="px-4 py-3">Difficulty</th><th className="px-4 py-3">Test Cases</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
              </tr></thead>
              <tbody>{questions.map((q: any) => (
                <tr key={q.id} className="border-t">
                  <td className="px-4 py-3 text-sm font-medium">{q.title}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded ${q.difficulty === "easy" ? "bg-green-100 text-green-700" : q.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{q.difficulty}</span></td>
                  <td className="px-4 py-3 text-sm">{q.testCaseCount}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded ${q.status === "published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{q.status}</span></td>
                  <td className="px-4 py-3">
                    <button onClick={() => startEditQ(q.id)} className="text-blue-600 text-xs mr-2">Edit</button>
                    <button onClick={async () => { await togglePublicQuestion(q.id); setQuestions(await getAdminPublicQuestions()) }} className={`text-xs ${q.status === "published" ? "text-red-500" : "text-green-600"}`}>{q.status === "published" ? "Retire" : "Publish"}</button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}

        {tab === "logs" && (
          <table className="w-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
              <th className="px-4 py-3">Admin</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Target</th><th className="px-4 py-3">Details</th><th className="px-4 py-3">Time</th>
            </tr></thead>
            <tbody>{logs.map((l: any) => (
              <tr key={l.id} className="border-t">
                <td className="px-4 py-3 text-sm">{l.Admin?.name}</td>
                <td className="px-4 py-3 text-sm font-medium">{l.action}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{l.target_type}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{JSON.stringify(l.details)}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{new Date(l.created_at).toLocaleString()}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  )
}
