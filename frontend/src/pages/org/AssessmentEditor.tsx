import AccessControl from "../../components/AccessControl"
import { getOrgMembers as fetchOrgMembers, removeInvitation } from "../../services/api"
import { useEffect, useState } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { createAssessment, getOrgAssessment, updateAssessment, publishAssessment, closeAssessment, getOrgQuestions, addAssessmentQuestion, removeAssessmentQuestion, inviteCandidates, getAssessmentResults, updateAssessmentQuestionMarks, getOrg, releaseResults as releaseResultsApi } from "../../services/api"
import { useAuth } from "../../context/AuthContext"

export default function AssessmentEditor() {
  const { orgId, assessmentId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const isEditing = !!assessmentId

  const [orgRole, setOrgRole] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [duration, setDuration] = useState(60)
  const [windowStart, setWindowStart] = useState("")
  const [windowEnd, setWindowEnd] = useState("")
  const [scheduleMode, setScheduleMode] = useState("fixed")
  const [status, setStatus] = useState("draft")
  const [assessmentQuestions, setAssessmentQuestions] = useState<any[]>([])
  const [invitations, setInvitations] = useState<any[]>([])
  const [orgQuestions, setOrgQuestions] = useState<any[]>([])
  const [results, setResults] = useState<any>(null)
  const [inviteEmails, setInviteEmails] = useState("")
  const [inviting, setInviting] = useState(false)
  const [removingInviteId, setRemovingInviteId] = useState<string | null>(null)
  const [questionMarks, setQuestionMarks] = useState<Record<string, number>>({})
  const [activeTab, setActiveTab] = useState<"details" | "questions" | "invites" | "results">("details")
  const [saving, setSaving] = useState(false)
  const [clipboardRestricted, setClipboardRestricted] = useState(false)
  const [tabSwitchDetection, setTabSwitchDetection] = useState(false)
  const [editAccess, setEditAccess] = useState("all")
  const [viewAccess, setViewAccess] = useState("all")
  const [orgMembers, setOrgMembers] = useState<{id:string,email:string,role:string}[]>([])
  const [error, setError] = useState("")
  const [resultsReleased, setResultsReleased] = useState(false)
  const [attemptCount, setAttemptCount] = useState(0)
  const [filterAllDone, setFilterAllDone] = useState(false)
  const [filterClean, setFilterClean] = useState(false)
  const [sortFastest, setSortFastest] = useState(false)
  const [sortHighest, setSortHighest] = useState(false)

  function toLocalInput(utcString: string) {
    const d = new Date(utcString)
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  }

  useEffect(() => {
    if (!user) { navigate("/login"); return }
    if (!orgId) return
    getOrg(orgId).then(o => setOrgRole(o.role)).catch(() => {})
    getOrgQuestions(orgId).then(setOrgQuestions).catch(() => {})
    if (isEditing && assessmentId) {
      getOrgAssessment(orgId, assessmentId).then(a => {
        setTitle(a.title)
        setDescription(a.description || "")
        setDuration(a.duration_minutes)
        setWindowStart(a.window_start ? toLocalInput(a.window_start) : "")
        setWindowEnd(a.window_end ? toLocalInput(a.window_end) : "")
        setScheduleMode(a.schedule_mode || "fixed")
        setStatus(a.status)
        setClipboardRestricted(a.clipboard_restricted || false)
        setEditAccess(a.edit_access || "all")
        setViewAccess(a.view_access || "all")
        setTabSwitchDetection(a.tab_switch_detection || false)
        setAssessmentQuestions(a.questions || [])
        setInvitations(a.invitations || [])
        setResultsReleased(a.results_released || false)
        setAttemptCount(a.attemptCount || 0)
      }).catch(() => navigate(`/org/${orgId}`))
    }
  }, [orgId, assessmentId, user])

  const isOwner = orgRole === "owner"
  const isAuthor = orgRole === "owner" || orgRole === "author"
  const isReviewer = orgRole === "reviewer"

  useEffect(() => {
    if (isReviewer && isEditing) setActiveTab("results")
  }, [isReviewer, isEditing])

  useEffect(() => {
    if (!orgId) return
    fetchOrgMembers(orgId as string)
      .then((data: any) => { const list = Array.isArray(data) ? data : (data.members || []); setOrgMembers(list) })
      .catch(() => {})
  }, [orgId])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!orgId || !title.trim()) { setError("Title is required"); return }

    // Catch obvious timing mistakes here, before even hitting the network - the server
    // enforces the same rules (see assessmentService.js's validateTiming), so this is
    // just for instant feedback. A Fixed Window assessment is meaningless without both
    // times, and an End Time at or before Start Time silently produces a negative/zero
    // length exam (this is exactly the bug that slipped through before this check existed).
    if (scheduleMode === "fixed" && !windowStart) { setError("Fixed Window requires a Start Time"); return }
    if (scheduleMode === "fixed" && !windowEnd) { setError("Fixed Window requires an End Time"); return }
    if (windowStart && windowEnd && new Date(windowEnd).getTime() <= new Date(windowStart).getTime()) {
      setError("End Time must be after Start Time"); return
    }
    if (scheduleMode === "flexible" && (!Number.isFinite(duration) || duration <= 0)) {
      setError("Duration must be a positive number of minutes"); return
    }

    setSaving(true); setError("")
    const data = {
      title: title.trim(), description: description.trim() || null,
      durationMinutes: duration,
      // windowStart/windowEnd come from <input type="datetime-local">, which has no timezone info -
      // the browser treats that string as local time. Convert to a real UTC instant here before
      // sending, otherwise the server (and Postgres' timestamptz column) would wrongly assume the
      // naive string is already UTC, shifting the saved time by the browser's UTC offset every save.
      windowStart: windowStart ? new Date(windowStart).toISOString() : null,
      windowEnd: windowEnd ? new Date(windowEnd).toISOString() : null,
      scheduleMode, clipboardRestricted, tabSwitchDetection, editAccess, viewAccess,
    }
    try {
      if (isEditing && assessmentId) {
        await updateAssessment(orgId, assessmentId, data)
      } else {
        const created = await createAssessment(orgId, data)
        navigate(`/org/${orgId}/assessments/${created.id}`)
        return
      }
    } catch (err: any) { setError(err.response?.data?.error || "Failed to save") }
    finally { setSaving(false) }
  }

  async function handlePublish() {
    if (!orgId || !assessmentId) return
    try { await publishAssessment(orgId, assessmentId); setStatus("published") }
    catch (err: any) { setError(err.response?.data?.error || "Failed to publish") }
  }

  async function handleClose() {
    if (!orgId || !assessmentId) return
    try { await closeAssessment(orgId, assessmentId); setStatus("closed") }
    catch (err: any) { setError(err.response?.data?.error || "Failed to close") }
  }

  async function handleAddQuestion(questionId: string) {
    if (!orgId || !assessmentId) return
    try {
      const marks = questionMarks[questionId] || 10
      await addAssessmentQuestion(orgId, assessmentId, questionId, marks)
      const updated = await getOrgAssessment(orgId, assessmentId)
      setAssessmentQuestions(updated.questions || [])
    } catch (err: any) { setError(err.response?.data?.error || "Failed to add") }
  }

  async function handleRemoveQuestion(questionId: string) {
    if (!orgId || !assessmentId) return
    try {
      await removeAssessmentQuestion(orgId, assessmentId, questionId)
      setAssessmentQuestions(assessmentQuestions.filter(q => q.question_id !== questionId))
    } catch (err: any) { setError(err.response?.data?.error || "Failed to remove question") }
  }

  async function handleInvite() {
    if (!orgId || !assessmentId || !inviteEmails.trim()) return
    const emails = inviteEmails.split(/[,\n]/).map(e => e.trim().toLowerCase()).filter(Boolean)
    setInviting(true); setError("")
    try {
      await inviteCandidates(orgId, assessmentId, emails)
      const updated = await getOrgAssessment(orgId, assessmentId)
      setInvitations(updated.invitations || [])
      setInviteEmails("")
    } catch (err: any) { setError(err.response?.data?.error || "Failed to invite") }
    finally { setInviting(false) }
  }

  async function handleRemoveInvite(invitationId: string) {
    if (!orgId || !assessmentId) return
    setRemovingInviteId(invitationId)
    try {
      await removeInvitation(orgId, assessmentId, invitationId)
      setInvitations(invitations.filter((inv: any) => inv.id !== invitationId))
    } catch (err: any) { setError(err.response?.data?.error || "Failed to remove") }
    finally { setRemovingInviteId(null) }
  }

  async function handleReleaseResults() {
    if (!orgId || !assessmentId || resultsReleased) return
    if (!confirm("Release results to all candidates? This cannot be undone.")) return
    try {
      const res = await releaseResultsApi(orgId, assessmentId)
      setResultsReleased(res.results_released)
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to release results")
    }
  }

  async function handleLoadResults() {
    if (!orgId || !assessmentId) return
    try { setResults(await getAssessmentResults(orgId, assessmentId)) }
    catch (err: any) {
      if (err.response?.status === 403) {
        setResults({ noAccess: true })
      } else {
        setError("Failed to load results")
      }
    }
  }

  async function handleUpdateMarks(questionId: string, newMarks: number) {
    if (!orgId || !assessmentId) return
    try {
      await updateAssessmentQuestionMarks(orgId, assessmentId, questionId, newMarks)
      const updated = await getOrgAssessment(orgId, assessmentId)
      setAssessmentQuestions(updated.questions || [])
    } catch {}
  }

  useEffect(() => { if (activeTab === "results" && isEditing) handleLoadResults() }, [activeTab])

  if (!user) return null

  const addedQuestionIds = assessmentQuestions.map((q: any) => q.question_id)
  const availableQuestions = orgQuestions.filter((q: any) => !addedQuestionIds.includes(q.id) && q.status === "published")
  const statusStyle: Record<string, string> = { draft: "bg-yellow-100 text-yellow-700", published: "bg-green-100 text-green-700", closed: "bg-red-100 text-red-700" }

  const allTabs = isReviewer
    ? [{ key: "results", label: "Results" }]
    : isEditing
      ? [{ key: "details", label: "Details" }, { key: "questions", label: "Questions" }, { key: "invites", label: "Invitations" }, { key: "results", label: "Results" }]
      : [{ key: "details", label: "Details" }]

  return (
    <div className="max-w-4xl mx-auto px-6 py-6">
      <Link to={`/org/${orgId}`} className="text-gray-500 hover:text-blue-600 text-sm">← Back to organisation</Link>
      <div className="flex items-center gap-3 mt-3 mb-6">
        <h1 className="text-2xl font-bold">{isEditing ? title || "Assessment" : "New Assessment"}</h1>
        {isEditing && <span className={`text-xs font-semibold px-3 py-1 rounded ${statusStyle[status] || ""}`}>{status}</span>}
      </div>

      {allTabs.length > 1 && (
        <div className="flex border-b mb-6">
          {allTabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key as any)}
              className={`px-5 py-3 text-sm font-medium ${activeTab === t.key ? "border-b-2 border-blue-500 text-blue-600" : "text-gray-500 hover:text-gray-700"}`}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      {activeTab === "details" && isAuthor && (
        <form onSubmit={handleSave} className="border rounded-lg p-5">
          <label className="block text-sm font-semibold text-gray-600 mb-1">Title</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. JavaScript Basics Test" className="w-full border px-3 py-2 rounded text-sm mb-4 focus:outline-none focus:border-blue-400" />

          <label className="block text-sm font-semibold text-gray-600 mb-1">Description (optional)</label>
          <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="What this assessment covers..." className="w-full border px-3 py-2 rounded text-sm mb-4 focus:outline-none focus:border-blue-400 resize-none" />

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-600 mb-2">Scheduling Mode</label>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="scheduleMode" checked={scheduleMode === "fixed"} onChange={() => setScheduleMode("fixed")} />
                <span className="text-sm text-gray-700">Fixed Window</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="scheduleMode" checked={scheduleMode === "flexible"} onChange={() => setScheduleMode("flexible")} />
                <span className="text-sm text-gray-700">Flexible Window</span>
              </label>
            </div>
          </div>

          {status === "published" && attemptCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
              <p className="text-xs text-amber-700">
                <strong>{attemptCount}</strong> student{attemptCount > 1 ? "s have" : " has"} already started this assessment. Changing duration or timing here will only affect students who start after this change - it will not affect attempts already in progress.
              </p>
            </div>
          )}

          {scheduleMode === "fixed" && (
            <div className="grid grid-cols-2 gap-4 mb-1">
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Start Time</label>
                <input type="datetime-local" value={windowStart} onChange={e => setWindowStart(e.target.value)} className="w-full border px-3 py-2 rounded text-sm focus:outline-none focus:border-blue-400" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">End Time</label>
                <input type="datetime-local" value={windowEnd} onChange={e => setWindowEnd(e.target.value)} className="w-full border px-3 py-2 rounded text-sm focus:outline-none focus:border-blue-400" />
              </div>
            </div>
          )}
          {scheduleMode === "fixed" && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-xs font-semibold text-blue-800 mb-1">How Fixed Window works:</p>
              <ul className="text-xs text-blue-700 list-disc ml-4 space-y-0.5">
                <li>The exam clock is tied to the exact Start Time and End Time you set here.</li>
                <li>Every student's timer ends at the same End Time, no matter when they open the page.</li>
                <li>Example: Start 2:30 PM, End 3:30 PM. A student who opens at 3:00 PM only gets 30 minutes.</li>
                <li>Use this when everyone must take the test in the same time slot (like a live exam hall).</li>
              </ul>
            </div>
          )}

          {scheduleMode === "flexible" && (
            <div className="grid grid-cols-3 gap-4 mb-1">
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Open From</label>
                <input type="datetime-local" value={windowStart} onChange={e => setWindowStart(e.target.value)} className="w-full border px-3 py-2 rounded text-sm focus:outline-none focus:border-blue-400" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Open Until</label>
                <input type="datetime-local" value={windowEnd} onChange={e => setWindowEnd(e.target.value)} className="w-full border px-3 py-2 rounded text-sm focus:outline-none focus:border-blue-400" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">Duration (minutes)</label>
                <input type="number" value={duration} onChange={e => setDuration(parseInt(e.target.value) || 60)} min={5} className="w-full border px-3 py-2 rounded text-sm focus:outline-none focus:border-blue-400" />
              </div>
            </div>
          )}
          {scheduleMode === "flexible" && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-xs font-semibold text-blue-800 mb-1">How Flexible Window works:</p>
              <ul className="text-xs text-blue-700 list-disc ml-4 space-y-0.5">
                <li>Students can click "Start" anytime between Open From and Open Until.</li>
                <li>Once a student clicks Start, they get the FULL Duration you set, no matter how close Open Until is.</li>
                <li>Example: Open 9:00 AM - 11:00 PM, Duration 3 hours. A student starting at 10:00 PM still gets the full 3 hours (ending at 1:00 AM) - the exam is NOT cut short.</li>
                <li>After Open Until passes, students who have not started yet will see "Expired" and cannot start. Students already in progress are not affected.</li>
                <li>Use this when students can attempt anytime in a wide window (like a take-home test).</li>
              </ul>
            </div>
          )}

          <div className="border-t pt-4 mt-4 mb-4">
            <h4 className="text-sm font-semibold text-gray-600 mb-3">Integrity Controls</h4>
            <label className="flex items-center gap-2 mb-2 cursor-pointer"><input type="checkbox" checked={clipboardRestricted} onChange={e => setClipboardRestricted(e.target.checked)} className="rounded" /><span className="text-sm text-gray-700">Restrict clipboard (block copy/cut/paste in editor)</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={tabSwitchDetection} onChange={e => setTabSwitchDetection(e.target.checked)} className="rounded" /><span className="text-sm text-gray-700">Detect tab switching (record when candidate leaves)</span></label>
          </div>

          <AccessControl orgId={orgId as string} assessmentId={assessmentId || null} editAccess={editAccess} viewAccess={viewAccess} onEditAccessChange={setEditAccess} onViewAccessChange={setViewAccess} members={orgMembers} />

          <div className="flex items-center gap-3 mt-4">
            <button type="submit" disabled={saving} className="bg-blue-600 text-white px-5 py-2 rounded text-sm disabled:opacity-50 hover:bg-blue-700">
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Assessment"}
            </button>
            {isEditing && status === "draft" && <button type="button" onClick={handlePublish} className="bg-green-600 text-white px-5 py-2 rounded text-sm hover:bg-green-700">Publish</button>}
            {isEditing && status === "published" && isOwner && <button type="button" onClick={handleClose} className="bg-red-500 text-white px-5 py-2 rounded text-sm hover:bg-red-600">Close</button>}
            {isEditing && <a href={`/org/${orgId}/assessments/${assessmentId}/preview`} target="_blank" className="bg-gray-100 text-gray-700 px-5 py-2 rounded text-sm hover:bg-gray-200 inline-block">Preview as Candidate</a>}
          </div>
        </form>
      )}

      {activeTab === "questions" && isAuthor && isEditing && (
        <div>
          <h3 className="text-sm font-semibold text-gray-600 mb-3">Questions in this assessment ({assessmentQuestions.length})</h3>
          {assessmentQuestions.length === 0 && <p className="text-gray-400 text-sm mb-4">No questions added yet.</p>}
          {assessmentQuestions.map((aq: any) => (
            <div key={aq.id} className="border rounded-lg p-3 mb-2 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400">#{aq.position}</span>
                <span className="font-medium text-gray-800">{aq.Question?.title}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <input type="number" min={1} defaultValue={aq.marks} onBlur={e => { const v = parseInt(e.target.value) || 10; if (v !== aq.marks) handleUpdateMarks(aq.question_id, v) }} className="w-16 border px-2 py-1 rounded text-sm text-center" />
                  <span className="text-xs text-gray-400">marks</span>
                </div>
                <button onClick={() => handleRemoveQuestion(aq.question_id)} className="text-red-500 text-xs hover:underline">Remove</button>
              </div>
            </div>
          ))}

          {availableQuestions.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-gray-600 mb-3">Available questions to add</h3>
              {availableQuestions.map((q: any) => (
                <div key={q.id} className="border rounded-lg p-3 mb-2 flex justify-between items-center bg-gray-50">
                  <div>
                    <span className="font-medium text-gray-800">{q.title}</span>
                    <span className={`ml-2 text-xs px-2 py-0.5 rounded ${q.difficulty === "easy" ? "bg-green-100 text-green-700" : q.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{q.difficulty}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="number" min={1} value={questionMarks[q.id] || 10} onChange={e => setQuestionMarks({...questionMarks, [q.id]: parseInt(e.target.value) || 10})} className="w-16 border px-2 py-1 rounded text-sm text-center" />
                    <span className="text-xs text-gray-400">marks</span>
                    <button onClick={() => handleAddQuestion(q.id)} className="text-blue-600 text-xs hover:underline">+ Add</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "invites" && isAuthor && isEditing && (
        <div>
          <div className="border border-blue-200 bg-blue-50 rounded-lg p-4 mb-6">
            <p className="text-sm font-semibold mb-2">Add candidate emails</p>
            <p className="text-xs text-gray-500 mb-2">Enter email addresses separated by commas or new lines. Candidates will be notified when you publish the assessment.</p>
            <textarea rows={3} value={inviteEmails} onChange={e => setInviteEmails(e.target.value)} disabled={inviting} placeholder="candidate1@email.com, candidate2@email.com" className="w-full border px-3 py-2 rounded text-sm font-mono mb-3 focus:outline-none focus:border-blue-400 resize-none disabled:opacity-50" />
            <button onClick={handleInvite} disabled={inviting} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2">
              {inviting && <span className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              {inviting ? "Adding..." : "Add to List"}
            </button>
          </div>

          <h3 className="text-sm font-semibold text-gray-600 mb-3">Candidates ({invitations.length})</h3>
          {invitations.length === 0 && <p className="text-gray-400 text-sm">No candidates added yet.</p>}
          {status === "draft" && invitations.length > 0 && <p className="text-xs text-blue-500 mb-3">Candidates will receive invitations when you publish the assessment.</p>}
          {invitations.map((inv: any) => (
            <div key={inv.id} className="border rounded-lg p-3 mb-2 flex justify-between items-center">
              <span className="text-sm text-gray-800">{inv.email}</span>
              <div className="flex items-center gap-3">
                {status !== "draft" && <span className={`text-xs px-2 py-0.5 rounded ${inv.status === "started" ? "bg-blue-100 text-blue-700" : inv.status === "finished" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>{inv.status}</span>}
                {status === "draft" && (
                  <button onClick={() => handleRemoveInvite(inv.id)} disabled={removingInviteId === inv.id}
                    className="text-red-400 hover:text-red-600 text-xs disabled:opacity-50">
                    {removingInviteId === inv.id ? "Removing..." : "✕ Remove"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "results" && isEditing && (
        <div>
          {isAuthor && <div className="flex items-center gap-3 mb-4">
              <button type="button" onClick={() => handleReleaseResults()} disabled={resultsReleased}
                className={`px-4 py-2 rounded text-sm font-medium transition ${resultsReleased ? "bg-green-600 text-white cursor-default" : "bg-yellow-500 text-white hover:bg-yellow-600 cursor-pointer"}`}>
                {resultsReleased ? "✓ Results Released" : "🔓 Release Results to Candidates"}
              </button>
              {resultsReleased && <span className="text-xs text-green-600 font-medium">Candidates can now view their scores</span>}
            </div>}
          {!results && <p className="text-gray-400">Loading results...</p>}
          {results && results.noAccess && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
              <p className="text-yellow-700 font-medium">You don't have permission to view results for this assessment.</p>
              <p className="text-yellow-600 text-sm mt-1">The assessment creator has restricted result access.</p>
            </div>
          )}
          {results && !results.noAccess && results.results?.length === 0 && <p className="text-gray-400">No attempts yet.</p>}
          {results && !results.noAccess && results.results?.length > 0 && (() => {
            let filtered = results.results
            if (filterAllDone) filtered = filtered.filter((r: any) => r.questionResults.every((q: any) => q.best))
            if (filterClean) filtered = filtered.filter((r: any) => (r.integrityViolations || 0) === 0)
            const timeTaken = (r: any) => r.finishedAt ? new Date(r.finishedAt).getTime() - new Date(r.startedAt).getTime() : Infinity
            if (sortHighest && sortFastest) {
              // Primary: highest marks first. Tiebreaker: fastest time wins among equal scores.
              filtered = [...filtered].sort((a: any, b: any) => (b.totalScore !== a.totalScore ? b.totalScore - a.totalScore : timeTaken(a) - timeTaken(b)))
            } else if (sortFastest) {
              filtered = [...filtered].sort((a: any, b: any) => timeTaken(a) - timeTaken(b))
            } else if (sortHighest) {
              filtered = [...filtered].sort((a: any, b: any) => b.totalScore - a.totalScore)
            }
            const showIntegrityFilter = clipboardRestricted || tabSwitchDetection
            return (
              <div>
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <button type="button" onClick={() => { setFilterAllDone(false); setFilterClean(false) }} className={`px-3 py-1.5 rounded text-xs font-medium ${!filterAllDone && !filterClean ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}>All</button>
                  <button type="button" onClick={() => setFilterAllDone(v => !v)} className={`px-3 py-1.5 rounded text-xs font-medium ${filterAllDone ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}>{filterAllDone ? "✓ " : ""}Completed All Questions</button>
                  <button type="button" onClick={() => setSortHighest(s => !s)} className={`px-3 py-1.5 rounded text-xs font-medium ${sortHighest ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-600"}`}>{sortHighest ? "✓ Sorted by Highest Marks" : "Sort by Highest Marks"}</button>
                  {showIntegrityFilter && (
                    <button type="button" onClick={() => setFilterClean(v => !v)} className={`px-3 py-1.5 rounded text-xs font-medium ${filterClean ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}>{filterClean ? "✓ " : ""}No Integrity Violations</button>
                  )}
                  <button type="button" onClick={() => setSortFastest(s => !s)} className={`px-3 py-1.5 rounded text-xs font-medium ${sortFastest ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-600"}`}>{sortFastest ? "✓ Sorted by Fastest" : "Sort by Fastest"}</button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
                        <th className="px-4 py-3">Candidate</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Score</th>
                        <th className="px-4 py-3">Started</th>
                        <th className="px-4 py-3">Finished</th>
                        {showIntegrityFilter && <th className="px-4 py-3">Integrity</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((r: any) => (
                        <tr key={r.user.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => navigate('/org/' + orgId + '/assessments/' + assessmentId + '/results/' + r.user.id)}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-sm text-blue-600 hover:underline">{r.user.name}</p>
                            <p className="text-xs text-gray-400">{r.user.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded ${r.status === "finished" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>{r.status}</span>
                          </td>
                          <td className="px-4 py-3 font-semibold">{r.totalScore} / {r.totalMarks}</td>
                          <td className="px-4 py-3 text-xs text-gray-500">{new Date(r.startedAt).toLocaleString()}</td>
                          <td className="px-4 py-3 text-xs text-gray-500">{r.finishedAt ? new Date(r.finishedAt).toLocaleString() : "-"}</td>
                          {showIntegrityFilter && (
                            <td className="px-4 py-3">
                              {r.integrityViolations > 0 ? (
                                <span className="text-xs px-2 py-0.5 rounded bg-red-100 text-red-700">{r.integrityViolations} flagged</span>
                              ) : (
                                <span className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-700">Clean</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}
