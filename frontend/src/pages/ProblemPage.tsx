import { useEffect, useState } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { getQuestion, runCode, runExamples, submitCode, getSubmission, getSubmissionHistory, getSubmissionDetail } from "../services/api"
import { useAuth } from "../context/AuthContext"
import { useDrafts } from "../hooks/useDrafts"
import CodeEditor from "../components/CodeEditor"
import LanguageSelector from "../components/LanguageSelector"
import DifficultyBadge from "../components/DifficultyBadge"
import TestCaseResults from "../components/TestCaseResults"

const DEFAULT_CODE: Record<string, string> = { python: "# Write your code here\n", javascript: "// Write your code here\n", typescript: "// Write your code here\n", cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}\n", c: "#include <stdio.h>\n\nint main() {\n    // Write your code here\n    return 0;\n}\n", java: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}\n", csharp: "using System;\n\nclass Program {\n    static void Main() {\n        // Write your code here\n    }\n}\n", go: "package main\n\nimport \"fmt\"\n\nfunc main() {\n    // Write your code here\n}\n", rust: "fn main() {\n    // Write your code here\n}\n", php: "<?php\n// Write your code here\n" }

export default function ProblemPage() {
  const { id: questionId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const draft = useDrafts(null)
  const [question, setQuestion] = useState<any>(null)
  const [selectedLanguage, setSelectedLanguage] = useState("python")
  const [code, setCode] = useState(DEFAULT_CODE.python)
  const [customInput, setCustomInput] = useState("")
  const [executionResult, setExecutionResult] = useState<any>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [activeTab, setActiveTab] = useState<"examples" | "custom" | "submit" | "history">("examples")
  const [isSolved, setIsSolved] = useState(false)
  const [submissionHistory, setSubmissionHistory] = useState<any[]>([])

  useEffect(() => { if (questionId) getQuestion(questionId).then(setQuestion).catch(() => setErrorMessage("Failed to load question")) }, [questionId])

  useEffect(() => {
    if (!questionId || !user) return
    const saved = draft.getCached(questionId, selectedLanguage)
    if (saved) setCode(saved)
    else setCode(DEFAULT_CODE[selectedLanguage] || "")
    draft.loadOne(questionId, selectedLanguage).then(dbCode => { if (dbCode) setCode(dbCode) })
  }, [questionId, user])

  useEffect(() => {
    if (!questionId || !user) return
    getSubmissionHistory(questionId).then(subs => { setSubmissionHistory(subs); if (subs.some((s: any) => s.verdict === "accepted")) setIsSolved(true) }).catch(() => {})
  }, [questionId, user])

  function handleLanguageChange(lang: string) {
    if (questionId && user) { draft.cancelDebounce(); draft.saveNow(questionId, selectedLanguage, code) }
    setSelectedLanguage(lang)
    if (questionId && user) {
      const saved = draft.getCached(questionId, lang)
      if (saved) { setCode(saved); return }
      draft.loadOne(questionId, lang).then(dbCode => { if (dbCode) setCode(dbCode); else setCode(DEFAULT_CODE[lang] || "") })
    } else { setCode(DEFAULT_CODE[lang] || "") }
  }

  function handleCodeChange(v: string) {
    setCode(v)
    if (questionId && user) draft.saveDebounced(questionId, selectedLanguage, v)
  }

  function ensureLoggedIn() { if (!user) { navigate("/login"); return false } return true }
  function resetEditor() { setCode(DEFAULT_CODE[selectedLanguage] || ""); setExecutionResult(null); setErrorMessage("") }

  async function loadPastSubmission(submissionId: string) {
    try { const d = await getSubmissionDetail(submissionId); setSelectedLanguage(d.language); setCode(d.code); setActiveTab("examples") }
    catch { setErrorMessage("Failed to load past submission") }
  }

  async function handleRunExamples() {
    if (!questionId || !ensureLoggedIn()) return
    setIsProcessing(true); setExecutionResult(null); setErrorMessage("")
    try { setExecutionResult({ type: "examples", data: await runExamples(questionId, code, selectedLanguage) }) }
    catch { setErrorMessage("Failed to run examples") }
    setIsProcessing(false)
  }

  async function handleRunCustomInput() {
    if (!ensureLoggedIn()) return
    setIsProcessing(true); setExecutionResult(null); setErrorMessage("")
    try { setExecutionResult({ type: "custom", data: await runCode(code, selectedLanguage, customInput) }) }
    catch { setErrorMessage("Failed to run code") }
    setIsProcessing(false)
  }

  async function handleSubmitCode() {
    if (!questionId || !ensureLoggedIn()) return
    setIsProcessing(true); setExecutionResult(null); setErrorMessage("")
    try {
      const { submissionId } = await submitCode(questionId, code, selectedLanguage)
      for (let i = 0; i < 15; i++) {
        await new Promise(r => setTimeout(r, 2000))
        const res = await getSubmission(submissionId)
        setExecutionResult({ type: "submit", data: res })
        if (res.status === "judged" || res.status === "failed") {
          if (res.verdict === "accepted") setIsSolved(true)
          getSubmissionHistory(questionId).then(setSubmissionHistory).catch(() => {})
          break
        }
      }
    } catch { setErrorMessage("Failed to submit code") }
    setIsProcessing(false)
  }

  if (errorMessage && !question) return <p className="p-6 text-red-500">{errorMessage}</p>
  if (!question) return <p className="p-6">Loading...</p>

  const tabs = [{ key: "examples", label: "Run Examples" }, { key: "custom", label: "Custom Input" }, { key: "submit", label: "Submit" }, { key: "history", label: "History" }]
  const saveStatus = draft.status === "saving" ? <span className="text-xs text-yellow-500">Saving...</span>
    : draft.status === "saved" ? <span className="text-xs text-green-500">✓ Saved</span>
    : draft.status === "failed" ? <span className="text-xs text-red-500">Save failed</span> : null

  return (
    <div className="max-w-full mx-auto px-8 py-8">
      <Link to="/" className="text-gray-500 hover:text-blue-600 text-sm bg-violet-200 rounded-3xl p-2 m-3">← Back to problems</Link>
      <div className="flex items-center gap-3 mt-7 mb-1">
        <h1 className="text-2xl font-bold">{question.title}</h1>
        <DifficultyBadge difficulty={question.difficulty} />
        {isSolved && <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Solved ✓</span>}
      </div>
      {question.tags?.length > 0 && <div className="flex gap-1 mb-4">{question.tags.map((tag: string) => <span key={tag} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded capitalize">{tag}</span>)}</div>}

      <div className="flex gap-6 mt-4">
        <div className="flex-1 min-w-0">
          <div className="border border-gray-200 rounded-lg p-5 mb-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Problem Statement</h3>
            <p className="whitespace-pre-wrap text-gray-800 leading-relaxed">{question.statement}</p>
          </div>
          <div className="border border-gray-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Examples</h3>
            {question.visibleCases.map((tc: any, i: number) => (
              <div key={tc.position} className={"rounded-lg bg-blue-50 border border-blue-100 p-5 font-mono text-base " + (i > 0 ? "mt-3" : "")}>
                <div className="flex gap-12">
                  <div><p className="text-sm text-blue-500 font-semibold mb-1">Input</p><pre className="text-gray-800">{tc.input.replace(/\\n/g, "\n")}</pre></div>
                  <div><p className="text-sm text-green-500 font-semibold mb-1">Expected Output</p><pre className="text-gray-800">{tc.expected_output.replace(/\\n/g, "\n")}</pre></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="w-[55%] shrink-0">
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-4 py-2 flex items-center justify-between border-b">
              <div className="flex items-center gap-3">
                <LanguageSelector language={selectedLanguage} onChange={handleLanguageChange} />
                <button onClick={resetEditor} className="text-xs text-gray-400 hover:text-red-500">Reset</button>
                {user && saveStatus}
              </div>
              {!user && <span className="text-xs text-yellow-600">Login required</span>}
            </div>
            <CodeEditor language={selectedLanguage} code={code} onChange={handleCodeChange} height="450px" />
          </div>

          <div className="mt-3 border border-gray-200 rounded-lg overflow-hidden">
            <div className="flex border-b">
              {tabs.map(t => <button key={t.key} onClick={() => setActiveTab(t.key as any)} className={`flex-1 px-3 py-2.5 text-sm text-center transition-colors ${activeTab === t.key ? "bg-white font-semibold text-gray-800 border-b-2 border-blue-500" : "bg-gray-50 text-gray-500 hover:text-gray-700"}`}>{t.label}</button>)}
            </div>
            <div className="p-4">
              {activeTab === "examples" && <div><p className="text-sm text-gray-500 mb-3">Test your code against the visible examples before submitting.</p><button onClick={handleRunExamples} disabled={isProcessing} className="bg-gray-700 text-white px-5 py-2 rounded text-sm disabled:opacity-50 hover:bg-gray-800">{isProcessing ? "Running..." : "▶ Run Examples"}</button></div>}
              {activeTab === "custom" && <div><p className="text-sm text-gray-500 mb-2">Provide your own input to debug your code.</p><textarea rows={3} value={customInput} onChange={e => setCustomInput(e.target.value)} placeholder="Enter your test input here..." className="w-full border border-gray-300 p-3 rounded-lg font-mono text-sm mb-3 focus:outline-none focus:border-blue-400 resize-none" /><button onClick={handleRunCustomInput} disabled={isProcessing} className="bg-gray-700 text-white px-5 py-2 rounded text-sm disabled:opacity-50 hover:bg-gray-800">{isProcessing ? "Running..." : "▶ Run Code"}</button></div>}
              {activeTab === "submit" && <div><p className="text-sm text-gray-500 mb-3">Your code will be tested against all cases, including hidden ones.</p><button onClick={handleSubmitCode} disabled={isProcessing} className="bg-green-600 text-white px-5 py-2 rounded text-sm disabled:opacity-50 hover:bg-green-700">{isProcessing ? "Judging..." : "Submit for Judging"}</button></div>}
              {activeTab === "history" && <div>
                {!user && <p className="text-sm text-gray-400">Login to see your submission history.</p>}
                {user && submissionHistory.length === 0 && <p className="text-sm text-gray-400">No submissions yet for this problem.</p>}
                {submissionHistory.map((s: any) => (
                  <div key={s.id} className={`p-3 mt-2 rounded-lg text-sm flex justify-between items-center border ${s.verdict === "accepted" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
                    <div className="flex items-center gap-3">
                      <span className={`font-bold ${s.verdict === "accepted" ? "text-green-600" : "text-red-500"}`}>{s.verdict === "accepted" ? "✓" : "✗"}</span>
                      <div><span className="font-semibold text-gray-800">{s.verdict || s.status}</span><span className="ml-2 text-gray-500">{s.passed_count}/{s.total_count}</span></div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-gray-400 text-xs">{s.language}</span>
                      <span className="text-gray-400 text-xs">{new Date(s.received_at).toLocaleString()}</span>
                      <button onClick={() => loadPastSubmission(s.id)} className="text-blue-600 hover:underline text-xs font-medium">Load</button>
                    </div>
                  </div>
                ))}
              </div>}
            </div>
          </div>

          {errorMessage && <p className="mt-3 text-red-500 text-sm">{errorMessage}</p>}

          {executionResult?.type === "examples" && <div className="mt-3 border border-gray-200 rounded-lg p-4"><TestCaseResults cases={executionResult.data.results} title="Example Results" /></div>}

          {executionResult?.type === "custom" && <div className="mt-3 border border-gray-200 rounded-lg p-4"><h4 className="font-semibold text-sm mb-2">Output</h4><div className="bg-gray-900 text-green-400 rounded p-3 font-mono text-sm">{executionResult.data.status !== "ok" && <p className="text-red-400 mb-1">{executionResult.data.status}</p>}<pre>{executionResult.data.stdout || "(no output)"}</pre>{executionResult.data.stderr && <pre className="text-red-400 mt-1">{executionResult.data.stderr}</pre>}</div><p className="text-xs text-gray-400 mt-2">Time: {executionResult.data.timeMs}ms</p></div>}

          {executionResult?.type === "submit" && executionResult.data.status === "judged" && <div className="mt-3 border border-gray-200 rounded-lg p-4">
            <div className={`flex items-center gap-3 mb-3 ${executionResult.data.verdict === "accepted" ? "text-green-700" : "text-red-600"}`}>
              <span className="text-2xl font-bold">{executionResult.data.verdict === "accepted" ? "✓" : "✗"}</span>
              <div><p className="font-bold text-lg">{executionResult.data.verdict || executionResult.data.status}</p><p className="text-sm opacity-75">{executionResult.data.passedCount}/{executionResult.data.totalCount} test cases passed</p></div>
            </div>
            <TestCaseResults cases={executionResult.data.cases || []} title="" />
          </div>}
        </div>
      </div>
    </div>
  )
}
