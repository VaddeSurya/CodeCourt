import { useRef, useState, useCallback } from "react"
import { saveDraft, getDraft, getAllDrafts } from "../services/api"
import { LANGUAGES } from "../utils/constants"

const DEBOUNCE_MS = 2000

export function useDrafts(assessmentId: string | null | undefined) {
  const [status, setStatus] = useState<"" | "saving" | "saved" | "failed">("")
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function loadAll() {
    try {
      const d = await getAllDrafts(assessmentId || null)
      const map: Record<string, string> = {}
      d.forEach((dr: any) => { map[`${dr.questionId}-${dr.language}`] = dr.code })
      setDrafts(map)
      if (Object.keys(map).length > 0) setStatus("saved")
      return map
    } catch { return {} }
  }

  async function loadOne(questionId: string, language: string) {
    try {
      const d = await getDraft(questionId, assessmentId || null, language)
      if (d && d.code) {
        setDrafts(prev => ({ ...prev, [`${questionId}-${language}`]: d.code }))
        setStatus("saved")
        return d.code
      }
      return null
    } catch { return null }
  }

  const saveNow = useCallback(async (questionId: string, language: string, code: string) => {
    setStatus("saving")
    try {
      await saveDraft(questionId, assessmentId || null, language, code)
      setDrafts(prev => ({ ...prev, [`${questionId}-${language}`]: code }))
      setStatus("saved")
    } catch { setStatus("failed") }
  }, [assessmentId])

  function saveDebounced(questionId: string, language: string, code: string) {
    if (timerRef.current) clearTimeout(timerRef.current)
    setStatus("saving")
    timerRef.current = setTimeout(() => saveNow(questionId, language, code), DEBOUNCE_MS)
    try { localStorage.setItem(`draft-${assessmentId || "practice"}-${questionId}-${language}`, code) } catch {}
  }

  function cancelDebounce() {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
  }

  function getCached(questionId: string, language: string) {
    const fromState = drafts[`${questionId}-${language}`]
    if (fromState) return fromState
    try { return localStorage.getItem(`draft-${assessmentId || "practice"}-${questionId}-${language}`) } catch { return null }
  }

  function hasDraft(questionId: string) {
    return LANGUAGES.some(l => !!drafts[`${questionId}-${l}`])
  }

  return { status, drafts, loadAll, loadOne, saveNow, saveDebounced, cancelDebounce, getCached, hasDraft }
}
