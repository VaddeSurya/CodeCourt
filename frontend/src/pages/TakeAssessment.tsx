import { useEffect, useState, useRef, useCallback } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { getAssessmentInfo, startAttempt, finishAttempt, submitCode, getSubmission, runCode, runExamples, getQuestion, getSubmissionHistory, getAttemptStatus } from "../services/api"
import { useAuth } from "../context/AuthContext"
import { useSocket } from "../context/SocketContext"
import { useDrafts } from "../hooks/useDrafts"
import { useIntegrity } from "../hooks/useIntegrity"
import CodeEditor from "../components/CodeEditor"
import LanguageSelector from "../components/LanguageSelector"
import AssessmentHeader from "../components/AssessmentHeader"
import QuestionNav from "../components/QuestionNav"
import AssessmentOverview from "../components/AssessmentOverview"
import AssessmentFinished from "../components/AssessmentFinished"
import AssessmentInfoScreen from "../components/AssessmentInfoScreen"
import IntegrityWarning from "../components/IntegrityWarning"
import ConnectionBanner from "../components/ConnectionBanner"

const DEFAULT_CODE: Record<string, string> = { python: "# Write your code here\n", javascript: "// Write your code here\n", typescript: "// Write your code here\n", cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}\n", c: "#include <stdio.h>\n\nint main() {\n    // Write your code here\n    return 0;\n}\n", java: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}\n", csharp: "using System;\n\nclass Program {\n    static void Main() {\n        // Write your code here\n    }\n}\n", go: "package main\n\nimport \"fmt\"\n\nfunc main() {\n    // Write your code here\n}\n", rust: "fn main() {\n    // Write your code here\n}\n", php: "<?php\n// Write your code here\n" }

// An in-page confirmation instead of the native confirm() dialog - a native dialog steals
// window focus, which fires a `blur` event and triggers a false tab-switch violation.
function FinishConfirmModal({ notAttempted, onCancel, onConfirm }: { notAttempted: number; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center">
      <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl p-6 max-w-sm w-full mx-4">
        <p className="text-white font-semibold mb-2">Are you sure you want to finish?</p>
        {notAttempted > 0 && <p className="text-gray-300 text-sm mb-2">{notAttempted} question(s) unanswered.</p>}
        <p className="text-gray-300 text-sm mb-5">You cannot come back.</p>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-1.5 rounded-full bg-gray-700 text-white text-sm font-medium hover:bg-gray-600">Cancel</button>
          <button onClick={onConfirm} className="px-4 py-1.5 rounded-full bg-blue-500 text-white text-sm font-medium hover:bg-blue-600">OK</button>
        </div>
      </div>
    </div>
  )
}

export default function TakeAssessment() {
  const { assessmentId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const draft = useDrafts(assessmentId)
  const { socket } = useSocket()
  const [phase, setPhase] = useState<"info" | "coding" | "finished">("info")
  const [info, setInfo] = useState<any>(null)
  const [attempt, setAttempt] = useState<any>(null)
  const [assessmentSettings, setAssessmentSettings] = useState<any>(null)
  const [questions, setQuestions] = useState<any[]>([])
  const [questionDetails, setQuestionDetails] = useState<Record<string, any>>({})
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [language, setLanguage] = useState("python")
  const [code, setCode] = useState(DEFAULT_CODE.python)
  const [customInput, setCustomInput] = useState("")
  const [result, setResult] = useState<any>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState("")
  const [timeLeft, setTimeLeft] = useState("")
  const [timeLeftSecs, setTimeLeftSecs] = useState(0)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [tab, setTab] = useState<"examples" | "custom" | "submit">("examples")
  const [submitted, setSubmitted] = useState<Record<number, any>>({})
  const [warning, setWarning] = useState<{ type: "clipboard" | "tab_return" | "question_added"; away?: number } | null>(null)
  const [finishConfirmOpen, setFinishConfirmOpen] = useState(false)
  const [timeWarning, setTimeWarning] = useState("")
  const [submitError, setSubmitError] = useState("")
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const warned5 = useRef(false)
  const warned1 = useRef(false)
  const currentIndexRef = useRef(currentIndex)
  currentIndexRef.current = currentIndex

  const getCurrentQuestion = useCallback(() => {
    const i = currentIndexRef.current
    if (i < 0 || !questions[i]) return null
    return { index: i, title: questions[i].Question?.title || "" }
  }, [questions])

  useIntegrity({
    assessmentId: assessmentId || "",
    clipboardRestricted: assessmentSettings?.clipboard_restricted || false,
    tabSwitchDetection: assessmentSettings?.tab_switch_detection || false,
    getCurrentQuestion,
    onWarning: (type, secs) => setWarning({ type, away: secs })
  })

  // Second-tab prevention
  useEffect(() => {
    if (!assessmentId || phase !== "coding") return
    const key = "ASSESSMENT_TAB_" + assessmentId
    const existing = localStorage.getItem(key)
    if (existing && Date.now() - parseInt(existing) < 5000) {
      setError("This assessment is already open in another tab. Please use that tab.")
      return
    }
    localStorage.setItem(key, Date.now().toString())
    const interval = setInterval(() => localStorage.setItem(key, Date.now().toString()), 2000)
    const onStorage = (e: StorageEvent) => {
      if (e.key === key && e.newValue && e.newValue !== localStorage.getItem(key)) {
        setError("This assessment was opened in another tab.")
      }
    }
    window.addEventListener("storage", onStorage)
    return () => { clearInterval(interval); window.removeEventListener("storage", onStorage); localStorage.removeItem(key) }
  }, [assessmentId, phase])

  useEffect(() => {
    if (!user || !assessmentId) { navigate("/login"); return }
    getAssessmentInfo(assessmentId).then(data => {
      setInfo(data)
      if (data.alreadyStarted && data.attemptStatus !== "finished") {
        beginAttempt()
      } else if (data.attemptStatus === "finished") {
        setPhase("finished")
        // Load questions too, so the finished screen shows the student's own question list
        // and submission status even after a page refresh, not just right after finishing live.
        getAttemptStatus(assessmentId).then(res => { if (res.questions) setQuestions(res.questions) }).catch(() => {})
      }
    }).catch(err => setError(err.response?.data?.error || "Failed to load"))
      .finally(() => setLoading(false))
  }, [assessmentId, user])

  function beginAttempt() {
    if (!assessmentId) return
    setStarting(true)
    startAttempt(assessmentId).then(data => {
      setAttempt(data.attempt)
      setQuestions(data.questions || [])
      if (data.assessment) setAssessmentSettings(data.assessment)
      if (data.attempt?.status === "finished") setPhase("finished")
      else setPhase("coding")
      draft.loadAll()
    }).catch(err => setError(err.response?.data?.error || "Failed to start"))
      .finally(() => setStarting(false))
  }

  useEffect(() => {
    if ((phase !== "coding" && phase !== "finished") || !questions.length) return
    questions.forEach((q, i) => {
      const qId = q.Question?.id || q.question_id
      if (qId && !questionDetails[qId]) getQuestion(qId).then(d => setQuestionDetails(prev => ({ ...prev, [qId]: d }))).catch(() => {})
      if (qId) getSubmissionHistory(qId).then(subs => {
        if (subs.length > 0) {
          const best = subs.reduce((a: any, b: any) => (b.verdict === "accepted" || (b.passed_count || 0) > (a.passed_count || 0)) ? b : a, subs[0])
          setSubmitted(prev => ({ ...prev, [i]: { verdict: best.verdict, passedCount: best.passed_count, totalCount: best.total_count } }))
        }
      }).catch(() => {})
    })
  }, [questions, phase])

  // Listen for new questions
  useEffect(() => {
    if (!socket || !assessmentId || phase !== "coding") return
    function onQuestionAdded(data: any) {
      if (data.assessmentId === assessmentId) {
        getAttemptStatus(assessmentId!).then(res => { if (res.questions) setQuestions(res.questions) }).catch(() => {})
        // Use an in-page banner instead of a native alert() - native alert/confirm dialogs
        // steal window focus, which triggers a false "tab switch" integrity violation.
        setWarning({ type: "question_added" })
      }
    }
    socket.on("question-added", onQuestionAdded)
    return () => { socket.off("question-added", onQuestionAdded) }
  }, [socket, assessmentId, phase])

  // Timer with time warnings
  useEffect(() => {
    if (!attempt || attempt.status === "finished" || phase !== "coding") return
    const tick = () => {
      const diff = new Date(attempt.ends_at).getTime() - Date.now()
      if (diff <= 0) {
        setTimeLeft("00:00"); setTimeLeftSecs(0)
        if (assessmentId) finishAttempt(assessmentId).then(() => setPhase("finished")).catch(() => {})
        if (timerRef.current) clearInterval(timerRef.current)
        return
      }
      const s = Math.floor(diff / 1000)
      setTimeLeftSecs(s)
      setTimeLeft(Math.floor(s / 60).toString().padStart(2, "0") + ":" + (s % 60).toString().padStart(2, "0"))

      // Time warnings
      if (s <= 300 && s > 295 && !warned5.current) {
        warned5.current = true
        setTimeWarning("5 minutes remaining!")
        setTimeout(() => setTimeWarning(""), 5000)
      }
      if (s <= 60 && s > 55 && !warned1.current) {
        warned1.current = true
        setTimeWarning("1 minute remaining! Submit your code now!")
        setTimeout(() => setTimeWarning(""), 5000)
      }
    }
    tick(); timerRef.current = setInterval(tick, 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [attempt, phase])

  const curQ = currentIndex >= 0 ? questions[currentIndex] : null
  const curQId = curQ?.Question?.id || curQ?.question_id
  const curDetail = curQId ? questionDetails[curQId] : null
  const totalMarks = questions.reduce((s: number, q: any) => s + (q.marks || 0), 0)
  const submittedCount = Object.keys(submitted).length
  const notAttempted = questions.length - submittedCount

  // Get starter code for current question and language
  function getStarterCode(qId: string, lang: string): string {
    const q = questions.find((x: any) => (x.Question?.id || x.question_id) === qId)
    const starter = q?.Question?.starter_code
    if (starter && starter[lang]) return starter[lang]
    return DEFAULT_CODE[lang] || ""
  }

  function handleCodeChange(v: string) { setCode(v); if (curQId) draft.saveDebounced(curQId, language, v) }

  async function switchQuestion(i: number) {
    if (currentIndex >= 0 && curQId) { draft.cancelDebounce(); await draft.saveNow(curQId, language, code) }
    setCurrentIndex(i)
    if (i >= 0) {
      const qId = questions[i]?.Question?.id || questions[i]?.question_id
      const cached = draft.getCached(qId, language)
      setCode(cached || getStarterCode(qId, language))
    }
    setResult(null); setSubmitError(""); setTab("examples")
  }

  async function changeLang(lang: string) {
    if (currentIndex >= 0 && curQId) { draft.cancelDebounce(); await draft.saveNow(curQId, language, code) }
    setLanguage(lang)
    if (currentIndex >= 0) {
      const qId = questions[currentIndex]?.Question?.id || questions[currentIndex]?.question_id
      const cached = draft.getCached(qId, lang)
      setCode(cached || getStarterCode(qId, lang))
    }
  }

  async function handleRunExamples() { if (!curQId) return; setProcessing(true); setResult(null); try { setResult({ type: "examples", data: await runExamples(curQId, code, language) }) } catch {} setProcessing(false) }
  async function handleRunCustom() { setProcessing(true); setResult(null); try { setResult({ type: "custom", data: await runCode(code, language, customInput) }) } catch {} setProcessing(false) }
  async function handleSubmit() {
    if (!curQId) return; setProcessing(true); setResult(null); setSubmitError("")
    try {
      const { submissionId } = await submitCode(curQId, code, language, assessmentId)
      for (let i = 0; i < 15; i++) { await new Promise(r => setTimeout(r, 2000)); const res = await getSubmission(submissionId); setResult({ type: "submit", data: res }); if (res.status === "judged" || res.status === "failed") { setSubmitted(prev => ({ ...prev, [currentIndex]: { verdict: res.verdict, passedCount: res.passedCount, totalCount: res.totalCount } })); break } }
    } catch (err: any) {
      const msg = err?.response?.data?.error || ""
      // The server (not just our countdown) now enforces the exam deadline - this is the
      // friendly version of that rejection, for clock-skew / already-ran-out edge cases
      // where the frontend timer hadn't caught up yet.
      if (/time for this assessment has ended|already finished/i.test(msg)) {
        setSubmitError("Time's up — this assessment has already ended, so this answer couldn't be submitted.")
        setPhase("finished")
      } else {
        setSubmitError(msg || "Failed to submit. Please try again.")
      }
    }
    setProcessing(false)
  }
  function handleFinish() {
    if (!assessmentId) return
    // Show an in-page confirmation instead of the native confirm() dialog - a native dialog
    // steals window focus, which fires a `blur` event and triggers a false tab-switch violation.
    setFinishConfirmOpen(true)
  }
  async function confirmFinish() {
    setFinishConfirmOpen(false)
    if (!assessmentId) return
    if (curQId) { draft.cancelDebounce(); await draft.saveNow(curQId, language, code) }
    try { await finishAttempt(assessmentId); setPhase("finished") } catch {}
  }
  function checkDraft(i: number) { const qId = questions[i]?.Question?.id || questions[i]?.question_id; return qId ? draft.hasDraft(qId) : false }

  if (!user) return null
  if (loading) return <p className="p-6 text-center text-gray-400">Loading...</p>
  if (error && !attempt) return <div className="max-w-2xl mx-auto px-6 py-20 text-center"><p className="text-red-500 mb-4">{error}</p><Link to="/my-assessments" className="text-blue-600 hover:underline text-sm">Back</Link></div>
  if (phase === "info" && info) return <AssessmentInfoScreen info={info} onStart={beginAttempt} starting={starting} />
  if (phase === "finished") return <AssessmentFinished questions={questions} submittedResults={submitted} assessmentId={assessmentId} />

  const statusBadge = draft.status === "saving" ? <span className="text-xs text-yellow-400">Saving...</span> : draft.status === "saved" ? <span className="text-xs text-green-400">Saved</span> : draft.status === "failed" ? <span className="text-xs text-red-400">Save failed</span> : null
  const integrityBadges = <>{assessmentSettings?.clipboard_restricted && <span className="text-[10px] bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded">Clipboard Restricted</span>}{assessmentSettings?.tab_switch_detection && <span className="text-[10px] bg-yellow-500/20 text-yellow-300 px-1.5 py-0.5 rounded">Tab Monitored</span>}</>

  if (currentIndex === -1) return (
    <div className="h-screen flex flex-col">
      <ConnectionBanner />
      {warning && <IntegrityWarning type={warning.type} awaySeconds={warning.away} onClose={() => setWarning(null)} />}
      {finishConfirmOpen && <FinishConfirmModal notAttempted={notAttempted} onCancel={() => setFinishConfirmOpen(false)} onConfirm={confirmFinish} />}
      {timeWarning && <div className="bg-yellow-500 text-black text-center py-2 text-sm font-bold animate-pulse">{timeWarning}</div>}
      <AssessmentHeader timeLeft={timeLeft} timeLeftSecs={timeLeftSecs} submittedCount={submittedCount} totalQuestions={questions.length} onFinish={handleFinish} leftContent={<><span className="font-bold">Assessment</span>{integrityBadges}</>} />
      <AssessmentOverview questions={questions} submittedResults={submitted} hasDraft={checkDraft} totalMarks={totalMarks} onSelect={switchQuestion} />
    </div>
  )

  const tabs = [{ key: "examples", label: "Run Examples" }, { key: "custom", label: "Custom Input" }, { key: "submit", label: "Submit" }]
  return (
    <div className="h-screen flex flex-col">
      <ConnectionBanner />
      {warning && <IntegrityWarning type={warning.type} awaySeconds={warning.away} onClose={() => setWarning(null)} />}
      {finishConfirmOpen && <FinishConfirmModal notAttempted={notAttempted} onCancel={() => setFinishConfirmOpen(false)} onConfirm={confirmFinish} />}
      {timeWarning && <div className="bg-yellow-500 text-black text-center py-2 text-sm font-bold animate-pulse">{timeWarning}</div>}
      <AssessmentHeader timeLeft={timeLeft} timeLeftSecs={timeLeftSecs} submittedCount={submittedCount} totalQuestions={questions.length} onFinish={handleFinish}
        leftContent={<><button onClick={() => switchQuestion(-1)} className="text-gray-300 hover:text-white text-sm">Overview</button><span className="font-bold">Q{currentIndex + 1}. {curQ?.Question?.title}</span><span className="text-xs bg-white/20 px-2 py-0.5 rounded">{curQ?.marks} marks</span>{integrityBadges}</>}
        statusBadge={statusBadge} />
      <div className="flex-1 flex overflow-hidden">
        <QuestionNav questions={questions} currentIndex={currentIndex} submittedResults={submitted} hasDraft={checkDraft} onSelect={switchQuestion} />
        <div className="w-[45%] border-r overflow-y-auto p-6">
          {curQ && <><h2 className="text-xl font-bold mb-2">Q{currentIndex + 1}. {curQ.Question?.title}</h2>
            <div className="flex items-center gap-2 mb-4"><span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-semibold">{curQ.marks} marks</span><span className={"text-xs px-2 py-0.5 rounded " + (curQ.Question?.difficulty === "easy" ? "bg-green-100 text-green-700" : curQ.Question?.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700")}>{curQ.Question?.difficulty}</span></div>
            <p className="whitespace-pre-wrap text-gray-800 leading-relaxed">{curQ.Question?.statement}</p>
            {curDetail?.visibleCases?.length > 0 && <div className="mt-6"><h3 className="text-sm font-semibold text-gray-600 mb-2">Examples</h3>{curDetail.visibleCases.map((tc: any) => <div key={tc.position} className="rounded-lg bg-blue-50 border border-blue-100 p-4 font-mono text-sm mb-2"><div className="flex gap-8"><div><p className="text-xs text-blue-500 font-semibold mb-1">Input</p><pre>{tc.input?.replace(/\\n/g, "\n")}</pre></div><div><p className="text-xs text-green-500 font-semibold mb-1">Expected</p><pre>{tc.expected_output?.replace(/\\n/g, "\n")}</pre></div></div></div>)}</div>}
          </>}
        </div>
        <div className="flex-1 flex flex-col">
          <div className="bg-gray-50 px-4 py-2 flex items-center gap-3 border-b shrink-0"><LanguageSelector language={language} onChange={changeLang} /><button onClick={() => { const qId = questions[currentIndex]?.Question?.id || questions[currentIndex]?.question_id; setCode(getStarterCode(qId, language)) }} className="text-xs text-gray-400 hover:text-red-500">Reset</button></div>
          <div className="flex-1 min-h-0"><CodeEditor language={language} code={code} onChange={handleCodeChange} height="400px" clipboardRestricted={assessmentSettings?.clipboard_restricted || false} onClipboardBlocked={() => setWarning({ type: "clipboard" })} /></div>
          <div className="border-t shrink-0">
            <div className="flex border-b">{tabs.map(t => <button key={t.key} onClick={() => setTab(t.key as any)} className={"flex-1 px-3 py-2 text-xs text-center " + (tab === t.key ? "bg-white font-semibold border-b-2 border-blue-500 text-gray-800" : "bg-gray-50 text-gray-500")}>{t.label}</button>)}</div>
            <div className="p-3">
              {tab === "examples" && <button onClick={handleRunExamples} disabled={processing} className="bg-gray-700 text-white px-4 py-1.5 rounded text-sm disabled:opacity-50">{processing ? "Running..." : "Run Examples"}</button>}
              {tab === "custom" && <div><textarea rows={2} value={customInput} onChange={e => setCustomInput(e.target.value)} placeholder="Enter input..." className="w-full border p-2 rounded font-mono text-xs mb-2 resize-none" /><button onClick={handleRunCustom} disabled={processing} className="bg-gray-700 text-white px-4 py-1.5 rounded text-sm disabled:opacity-50">{processing ? "Running..." : "Run"}</button></div>}
              {tab === "submit" && <div className="flex items-center gap-3"><button onClick={handleSubmit} disabled={processing} className="bg-green-600 text-white px-4 py-1.5 rounded text-sm disabled:opacity-50">{processing ? "Judging..." : "Submit"}</button>{submitError && <span className="text-sm font-semibold text-red-500">{submitError}</span>}{!submitError && result?.type === "submit" && result.data.status === "judged" && <span className={"text-sm font-semibold " + (result.data.verdict === "accepted" ? "text-green-600" : "text-red-500")}>{result.data.verdict} - {result.data.passedCount}/{result.data.totalCount}</span>}</div>}
            </div>
            {result?.type === "examples" && <div className="px-3 pb-3 max-h-40 overflow-y-auto">{result.data.results.map((r: any) => <div key={r.position} className={"p-2 mt-1 rounded text-xs " + (r.passed ? "bg-green-100" : "bg-red-100")}><strong>Case {r.position}: {r.status}</strong> Input: {r.input} Expected: {r.expected?.replace(/\\n/g, "\n")} Got: {r.stdout}</div>)}</div>}
            {result?.type === "custom" && <div className="px-3 pb-3"><div className="bg-gray-900 text-green-400 rounded p-2 font-mono text-xs">{result.data.status !== "ok" && <p className="text-red-400">{result.data.status}</p>}<pre>{result.data.stdout || "(no output)"}</pre>{result.data.stderr && <pre className="text-red-400">{result.data.stderr}</pre>}</div></div>}
            {result?.type === "submit" && result.data.status === "judged" && result.data.cases && <div className="px-3 pb-3 max-h-40 overflow-y-auto">{result.data.cases.map((c: any) => <div key={c.position} className={"p-2 mt-1 rounded text-xs " + (c.passed ? "bg-green-100" : "bg-red-100")}><strong>Case {c.position}:</strong> {c.status}{!c.hidden && <span className="ml-2">Input: {c.input} Got: {c.stdout}</span>}{c.hidden && <span className="ml-2 text-gray-500">(hidden)</span>}</div>)}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
