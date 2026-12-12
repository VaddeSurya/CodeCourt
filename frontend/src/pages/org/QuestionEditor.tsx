import { useEffect, useState } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { createOrgQuestion, getOrgQuestion, updateOrgQuestion, publishOrgQuestion, unpublishOrgQuestion, deleteOrgQuestion } from "../../services/api"
import { useAuth } from "../../context/AuthContext"

interface TestCaseInput { input: string; expectedOutput: string; hidden: boolean }

export default function QuestionEditor() {
  const { orgId, questionId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const isEditing = !!questionId

  const [title, setTitle] = useState("")
  const [statement, setStatement] = useState("")
  const [difficulty, setDifficulty] = useState("easy")
  const [tags, setTags] = useState("")
  const [_starterCode, _setStarterCode] = useState<Record<string,string>>({ python: "", javascript: "", cpp: "", java: "" })
  const [testCases, setTestCases] = useState<TestCaseInput[]>([{ input: "", expectedOutput: "", hidden: false }])
  const [status, setStatus] = useState("draft")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!user) { navigate("/login"); return }
    if (isEditing && orgId && questionId) {
      getOrgQuestion(orgId, questionId).then(q => {
        setTitle(q.title)
        setStatement(q.statement)
        setDifficulty(q.difficulty)
        setTags((q.tags || []).join(", "))
        setStatus(q.status)
        if (q.testCases && q.testCases.length > 0) {
          setTestCases(q.testCases.map((tc: any) => ({ input: tc.input, expectedOutput: tc.expected_output, hidden: tc.hidden })))
        }
      }).catch(() => navigate(`/org/${orgId}`))
    }
  }, [orgId, questionId, user])

  function addTestCase() { setTestCases([...testCases, { input: "", expectedOutput: "", hidden: false }]) }
  function removeTestCase(index: number) { if (testCases.length <= 1) return; setTestCases(testCases.filter((_, i) => i !== index)) }
  function updateTestCase(index: number, field: string, value: any) { setTestCases(testCases.map((tc, i) => i === index ? { ...tc, [field]: value } : tc)) }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!orgId || !title.trim() || !statement.trim()) { setError("Title and statement are required"); return }
    const validTcs = testCases.filter(tc => tc.input.trim() || tc.expectedOutput.trim())
    if (validTcs.length < 2) { setError("At least 2 test cases required"); return }
    if (!validTcs.some(tc => !tc.hidden)) { setError("At least 1 test case must be visible"); return }
    setSaving(true); setError("")
    const data = { title: title.trim(), statement: statement.trim(), difficulty, tags: tags.split(",").map(t => t.trim().toLowerCase()).filter(Boolean), testCases: testCases.filter(tc => tc.input.trim() || tc.expectedOutput.trim()) }
    try {
      if (isEditing && questionId) { await updateOrgQuestion(orgId, questionId, data) }
      else { await createOrgQuestion(orgId, data) }
      navigate(`/org/${orgId}`)
    } catch (err: any) { setError(err.response?.data?.error || "Failed to save") }
    setSaving(false)
  }

  async function handlePublish() {
    if (!orgId || !questionId) return
    try { await publishOrgQuestion(orgId, questionId); setStatus("published") }
    catch (err: any) { setError(err.response?.data?.error || "Failed to publish") }
  }

  async function handleUnpublish() {
    if (!orgId || !questionId) return
    try { await unpublishOrgQuestion(orgId, questionId); setStatus("draft") }
    catch (err: any) { setError(err.response?.data?.error || "Failed to unpublish") }
  }

  async function handleDelete() {
    if (!orgId || !questionId || !confirm("Are you sure you want to delete this question?")) return
    try { await deleteOrgQuestion(orgId, questionId); navigate(`/org/${orgId}`) }
    catch (err: any) { setError(err.response?.data?.error || "Failed to delete") }
  }

  if (!user) return null

  const diffStyle: Record<string, string> = { easy: "bg-green-50 text-green-700 border-green-200", medium: "bg-yellow-50 text-yellow-700 border-yellow-200", hard: "bg-red-50 text-red-700 border-red-200" }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <Link to={`/org/${orgId}`} className="text-gray-400 hover:text-blue-600 text-sm transition">← Back to question bank</Link>
        <div className="flex items-center gap-3 mt-3 mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{isEditing ? "Edit Question" : "New Question"}</h1>
          {isEditing && <span className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${diffStyle[difficulty]}`}>{status}</span>}
        </div>

        <form onSubmit={handleSave}>
          <div className="bg-white border border-gray-200 rounded-xl p-6 mb-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Sum of Two Numbers"
              className="w-full border border-gray-300 px-4 py-2.5 rounded-lg text-sm mb-5 focus:outline-none focus:ring-2 focus:ring-blue-500" />

            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Problem Statement</label>
            <textarea rows={5} value={statement} onChange={e => setStatement(e.target.value)} placeholder="Describe the problem clearly..."
              className="w-full border border-gray-300 px-4 py-2.5 rounded-lg text-sm mb-5 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Difficulty</label>
                <select value={difficulty} onChange={e => setDifficulty(e.target.value)}
                  className="w-full border border-gray-300 px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tags (comma separated)</label>
                <input type="text" value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g. math, arrays"
                  className="w-full border border-gray-300 px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6 mb-4 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold text-gray-700">Test Cases <span className="text-xs text-gray-400 font-normal ml-1">(min 2 required, at least 1 visible)</span></h3>
              <button type="button" onClick={addTestCase} className="text-blue-600 text-sm hover:underline font-medium">+ Add Test Case</button>
            </div>

            {testCases.map((tc, index) => (
              <div key={index} className="border border-gray-200 rounded-xl p-4 mb-3 bg-gray-50/50">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-gray-600">Case {index + 1}</span>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5 text-sm text-gray-500 cursor-pointer">
                      <input type="checkbox" checked={tc.hidden} onChange={e => updateTestCase(index, "hidden", e.target.checked)} className="rounded" />
                      Hidden
                    </label>
                    {testCases.length > 1 && (
                      <button type="button" onClick={() => removeTestCase(index)} className="text-red-400 hover:text-red-600 text-xs transition">Remove</button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Input</label>
                    <textarea rows={2} value={tc.input} onChange={e => updateTestCase(index, "input", e.target.value)} placeholder="e.g. 5"
                      className="w-full border border-gray-300 px-3 py-2 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Expected Output</label>
                    <textarea rows={2} value={tc.expectedOutput} onChange={e => updateTestCase(index, "expectedOutput", e.target.value)} placeholder="e.g. 10"
                      className="w-full border border-gray-300 px-3 py-2 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}

          <div className="flex items-center gap-3">
            <button type="submit" disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition">
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Question"}
            </button>
            {isEditing && status === "draft" && (
              <button type="button" onClick={handlePublish} className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition">Publish</button>
            )}
            {isEditing && status === "published" && (
              <button type="button" onClick={handleUnpublish} className="bg-yellow-500 hover:bg-yellow-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition">Unpublish</button>
            )}
            {isEditing && (
              <button type="button" onClick={handleDelete} className="text-red-400 hover:text-red-600 text-sm ml-auto transition">Delete Question</button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
