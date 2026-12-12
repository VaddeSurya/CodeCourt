import { useState, useEffect } from "react"
import { useAuth } from "../context/AuthContext"
import { getAssessmentEditors, setAssessmentEditors } from "../services/api"

interface Member { id: string; email: string; name?: string; role: string }

interface Props {
  orgId: string
  assessmentId: string | null
  editAccess: string
  viewAccess: string
  onEditAccessChange: (val: string) => void
  onViewAccessChange: (val: string) => void
  members: Member[]
}

export default function AccessControl({ orgId, assessmentId, editAccess, viewAccess, onEditAccessChange, onViewAccessChange, members }: Props) {
  const { user } = useAuth()
  const [editors, setEditors] = useState<string[]>([])
  const [viewers, setViewers] = useState<string[]>([])

  const otherMembers = members.filter(m => m.id !== user?.id)
  const authors = otherMembers.filter(m => m.role === "author" || m.role === "owner")

  useEffect(() => {
    if (!assessmentId) return
    getAssessmentEditors(orgId, assessmentId)
      .then((data: any) => {
        setEditors(data.editors || [])
        setViewers(data.viewers || [])
      }).catch(() => {})
  }, [orgId, assessmentId])

  function toggle(list: string[], setList: (v: string[]) => void, id: string) {
    setList(list.includes(id) ? list.filter(x => x !== id) : [...list, id])
  }

  // Auto-save editors/viewers when they change
  useEffect(() => {
    if (!assessmentId) return
    if (editAccess !== "specific" && viewAccess !== "specific") return
    const timer = setTimeout(() => {
      setAssessmentEditors(orgId, assessmentId, { editors, viewers }).catch(() => {})
    }, 500)
    return () => clearTimeout(timer)
  }, [editors, viewers])

  return (
    <div className="border border-gray-200 rounded-xl p-5 bg-white mt-4 shadow-sm">
      {members.some(m => m.id === user?.id && m.role === "owner") && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-xs text-blue-700">
          As the org owner, you always have full access to all assessments regardless of these settings. These controls only affect authors and reviewers.
        </div>
      )}
      <h3 className="font-semibold text-gray-800 mb-3">Who can edit this assessment?</h3>
      <div className="flex flex-col gap-2 mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="editAccess" checked={editAccess === "creator"} onChange={() => onEditAccessChange("creator")} />
          <span className="text-sm">Only the creator</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="editAccess" checked={editAccess === "all"} onChange={() => onEditAccessChange("all")} />
          <span className="text-sm">All authors in this org</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="editAccess" checked={editAccess === "specific"} onChange={() => onEditAccessChange("specific")} />
          <span className="text-sm">Specific authors</span>
        </label>
      </div>
      {editAccess === "specific" && (
        <div className="ml-5 mb-4 border-l-2 border-blue-200 pl-4">
          {authors.length === 0 ? <p className="text-sm text-gray-400">No other authors in this org</p> : (
            <div className="space-y-2">
              {authors.map(m => (
                <label key={m.id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={editors.includes(m.id)} onChange={() => toggle(editors, setEditors, m.id)} />
                  <span className="text-sm">{m.name || m.email}</span>
                  <span className="text-xs text-gray-400">({m.role})</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <hr className="my-4" />

      <h3 className="font-semibold text-gray-800 mb-3">Who can view results?</h3>
      <div className="flex flex-col gap-2 mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="viewAccess" checked={viewAccess === "all"} onChange={() => onViewAccessChange("all")} />
          <span className="text-sm">All org members (owners, authors, reviewers)</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="viewAccess" checked={viewAccess === "creator"} onChange={() => onViewAccessChange("creator")} />
          <span className="text-sm">Only the creator</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="viewAccess" checked={viewAccess === "specific"} onChange={() => onViewAccessChange("specific")} />
          <span className="text-sm">Specific people</span>
        </label>
      </div>
      {viewAccess === "specific" && (
        <div className="ml-5 mb-4 border-l-2 border-green-200 pl-4">
          {otherMembers.length === 0 ? <p className="text-sm text-gray-400">No other members in this org</p> : (
            <div className="space-y-2">
              {otherMembers.map(m => (
                <label key={m.id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={viewers.includes(m.id)} onChange={() => toggle(viewers, setViewers, m.id)} />
                  <span className="text-sm">{m.name || m.email}</span>
                  <span className="text-xs text-gray-400">({m.role})</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {(editAccess === "specific" || viewAccess === "specific") && (
        <p className="text-xs text-gray-400 mt-2">Specific permissions are saved automatically when you check/uncheck people above.</p>
      )}
    </div>
  )
}
