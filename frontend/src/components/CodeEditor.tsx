import { useEffect, useRef } from "react"
import Editor from "@monaco-editor/react"

interface CodeEditorProps {
  language: string
  code: string
  onChange: (code: string) => void
  height?: string
  clipboardRestricted?: boolean
  onClipboardBlocked?: () => void
}

const monacoLang: Record<string, string> = {
  python: "python",
  javascript: "javascript",
  typescript: "typescript",
  cpp: "cpp",
  c: "c",
  java: "java",
  csharp: "csharp",
  go: "go",
  rust: "rust",
  php: "php",
}

export default function CodeEditor({ language, code, onChange, height = "250px", clipboardRestricted = false, onClipboardBlocked }: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onClipboardBlocked)
  callbackRef.current = onClipboardBlocked

  useEffect(() => {
    if (!clipboardRestricted || !containerRef.current) return
    const el = containerRef.current

    function blockKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && ["v","c","x","V","C","X"].includes(e.key)) {
        e.preventDefault()
        e.stopPropagation()
        if (callbackRef.current) callbackRef.current()
      }
      if (e.shiftKey && e.key === "Insert") {
        e.preventDefault()
        e.stopPropagation()
        if (callbackRef.current) callbackRef.current()
      }
    }

    function blockClip(e: Event) {
      e.preventDefault()
      e.stopPropagation()
      if (callbackRef.current) callbackRef.current()
    }

    el.addEventListener("keydown", blockKey, true)
    el.addEventListener("paste", blockClip, true)
    el.addEventListener("copy", blockClip, true)
    el.addEventListener("cut", blockClip, true)

    return () => {
      el.removeEventListener("keydown", blockKey, true)
      el.removeEventListener("paste", blockClip, true)
      el.removeEventListener("copy", blockClip, true)
      el.removeEventListener("cut", blockClip, true)
    }
  }, [clipboardRestricted])

  return (
    <div ref={containerRef} className="border rounded overflow-hidden" style={{ height }}>
      <Editor
        height="100%"
        language={monacoLang[language] || "plaintext"}
        theme="vs-dark"
        value={code}
        onChange={(v) => onChange(v || "")}
        options={clipboardRestricted ? { contextmenu: false } : {}}
      />
    </div>
  )
}
