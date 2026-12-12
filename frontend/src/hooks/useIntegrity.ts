import { useEffect, useRef, useCallback } from "react"
import { logIntegrityEvent } from "../services/api"

interface Options {
  assessmentId: string
  clipboardRestricted: boolean
  tabSwitchDetection: boolean
  getCurrentQuestion: () => { index: number; title: string } | null
  onWarning?: (type: "clipboard" | "tab_return", awaySeconds?: number) => void
}

export function useIntegrity(options: Options) {
  const optsRef = useRef(options)
  optsRef.current = options
  const leftAt = useRef<number | null>(null)
  const alreadyLeft = useRef(false)

  const logEvent = useCallback((type: string, details?: string) => {
    const q = optsRef.current.getCurrentQuestion()
    logIntegrityEvent(optsRef.current.assessmentId, type, q?.index ?? null, q?.title ?? null, details).catch(() => {})
  }, [])

  useEffect(() => {
    if (!options.clipboardRestricted) return
    function block(e: ClipboardEvent) {
      e.preventDefault()
      logEvent("clipboard_blocked", e.type)
      if (optsRef.current.onWarning) optsRef.current.onWarning("clipboard")
    }
    document.addEventListener("copy", block, true)
    document.addEventListener("cut", block, true)
    document.addEventListener("paste", block, true)
    return () => {
      document.removeEventListener("copy", block, true)
      document.removeEventListener("cut", block, true)
      document.removeEventListener("paste", block, true)
    }
  }, [options.clipboardRestricted, logEvent])

  useEffect(() => {
    if (!options.tabSwitchDetection) return
    function handleLeft() {
      if (alreadyLeft.current) return
      alreadyLeft.current = true
      leftAt.current = Date.now()
      logEvent("tab_left")
    }
    function handleReturn() {
      if (!alreadyLeft.current) return
      alreadyLeft.current = false
      const away = leftAt.current ? Math.round((Date.now() - leftAt.current) / 1000) : 0
      leftAt.current = null
      logEvent("tab_returned", "away for " + away + "s")
      if (optsRef.current.onWarning) optsRef.current.onWarning("tab_return", away)
    }
    function onVisibility() { 
      if (document.hidden) 
        handleLeft(); 
      else 
        handleReturn() 
      }
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("blur", handleLeft)
    window.addEventListener("focus", handleReturn)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("blur", handleLeft)
      window.removeEventListener("focus", handleReturn)
    }
  }, [options.tabSwitchDetection, logEvent])

  return { logEvent }
}
