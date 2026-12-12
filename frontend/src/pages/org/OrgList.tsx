import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { getMyOrgs, createOrg } from "../../services/api"
import { useAuth } from "../../context/AuthContext"

export default function OrgList() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [orgs, setOrgs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState("")
  const [error, setError] = useState("")
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!user) { navigate("/login"); return }
    getMyOrgs().then(setOrgs).finally(() => setLoading(false))
  }, [user])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true); setError("")
    try {
      const org = await createOrg(newName.trim())
      setOrgs([...orgs, { ...org, role: "owner" }])
      setNewName("")
      setShowCreate(false)
    } catch (err: any) { setError(err.response?.data?.error || "Failed to create") }
    setCreating(false)
  }

  if (!user) return null
  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><div className="text-gray-400">Loading...</div></div>

  const roleStyle: Record<string, string> = { owner: "bg-purple-50 text-purple-700 border-purple-200", author: "bg-blue-50 text-blue-700 border-blue-200", reviewer: "bg-gray-50 text-gray-600 border-gray-200" }
  const roleIcon: Record<string, string> = { owner: "O", author: "A", reviewer: "R" }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Organisations</h1>
            <p className="text-gray-500 text-sm mt-1">Manage your teams, questions, and assessments</p>
          </div>
          <button onClick={() => setShowCreate(!showCreate)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            + New Organisation
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="bg-white border border-blue-200 rounded-xl p-5 mb-6 shadow-sm">
            <p className="text-sm font-semibold text-gray-800 mb-3">Create a new organisation</p>
            <div className="flex gap-3">
              <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Organisation name"
                className="flex-1 border border-gray-300 px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="submit" disabled={creating}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition">
                {creating ? "Creating..." : "Create"}
              </button>
              <button type="button" onClick={() => setShowCreate(false)} className="text-gray-500 hover:text-gray-700 text-sm px-3">Cancel</button>
            </div>
            {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 rounded-lg mt-3">{error}</div>}
          </form>
        )}

        {orgs.length === 0 && !showCreate && (
          <div className="bg-white border border-gray-200 rounded-xl p-16 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
            </div>
            <p className="text-lg font-medium text-gray-700 mb-1">No organisations yet</p>
            <p className="text-sm text-gray-400">Create one to start building assessments.</p>
          </div>
        )}

        <div className="grid gap-3">
          {orgs.map((org: any) => (
            <Link key={org.id} to={`/org/${org.id}`} className="block bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md hover:border-blue-200 transition-all">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold ${org.role === "owner" ? "bg-purple-100 text-purple-600" : org.role === "author" ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-500"}`}>
                    {org.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{org.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">/{org.slug}</p>
                  </div>
                </div>
                <span className={`text-xs font-medium px-3 py-1.5 rounded-lg border ${roleStyle[org.role]}`}>{org.role}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
