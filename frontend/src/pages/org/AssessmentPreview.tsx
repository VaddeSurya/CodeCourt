import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import { previewAssessment } from "../../services/api"
import { effectiveDurationMinutes } from "../../utils/formatters"

const DEFAULT_CODE: Record<string, string> = {
  python: "# Write your code here\n",
  javascript: "// Write your code here\n",
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}\n',
  java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}\n'
}

export default function AssessmentPreview() {
  const { orgId, assessmentId } = useParams()
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState("")
  const [phase, setPhase] = useState<"info" | "overview" | "coding">("info")
  const [currentIndex, setCurrentIndex] = useState(0)
  const [language, setLanguage] = useState("python")

  useEffect(() => {
    if (!orgId || !assessmentId) return
    previewAssessment(orgId, assessmentId)
      .then(setData)
      .catch(err => setError(err.response?.data?.error || "Failed to load preview"))
  }, [orgId, assessmentId])

  if (error) return (
    <div className="max-w-2xl mx-auto p-8 text-center">
      <p className="text-red-500 mb-4">{error}</p>
      <Link to={`/org/${orgId}/assessments/${assessmentId}`} className="text-blue-600 hover:underline text-sm">← Back to assessment</Link>
    </div>
  )

  if (!data) return <div className="flex items-center justify-center min-h-[50vh]"><p className="text-gray-400">Loading preview...</p></div>

  const a = data.assessment
  const questions = data.questions || []
  const curQ = questions[currentIndex]
  const starterCode = curQ?.starterCode?.[language] || DEFAULT_CODE[language] || ""

  // INFO SCREEN
  if (phase === "info") return (
    <div className="h-screen flex flex-col">
      <div className="bg-yellow-500 text-white text-center py-2 text-sm font-medium">
        PREVIEW MODE — This is how candidates will see this assessment
        <Link to={`/org/${orgId}/assessments/${assessmentId}`} className="ml-4 underline">← Exit Preview</Link>
      </div>
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="max-w-lg w-full mx-4">
          <div className="bg-white border rounded-lg shadow-sm p-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-4">{a.title}</h1>
            {a.description && <p className="text-sm text-gray-600 mb-4">{a.description}</p>}
            <div className="border rounded-lg divide-y mb-4">
              <div className="flex justify-between px-4 py-2.5"><span className="text-sm text-gray-500">Questions</span><span className="text-sm font-semibold">{data.questionCount}</span></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-sm text-gray-500">Total Marks</span><span className="text-sm font-semibold">{data.totalMarks}</span></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-sm text-gray-500">Duration</span><span className="text-sm font-semibold">{effectiveDurationMinutes(a)} minutes</span></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-sm text-gray-500">Languages</span><span className="text-sm font-semibold">{data.languages?.join(", ")}</span></div>
              <div className="flex justify-between px-4 py-2.5"><span className="text-sm text-gray-500">Scoring</span><span className="text-sm font-semibold">Best submission per question</span></div>
            </div>
            {(a.clipboardRestricted || a.tabSwitchDetection) && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <p className="text-sm font-semibold text-yellow-800 mb-1">Integrity Controls</p>
                {a.clipboardRestricted && <p className="text-xs text-yellow-700">• Copy, cut, and paste are restricted</p>}
                {a.tabSwitchDetection && <p className="text-xs text-yellow-700">• Tab switching will be detected</p>}
              </div>
            )}
            <div className="bg-gray-50 border rounded-lg p-3 mb-5">
              <p className="text-xs text-gray-500 mb-1">• The timer starts when you click "Begin Assessment"</p>
              <p className="text-xs text-gray-500 mb-1">• You can switch between questions and resubmit</p>
              <p className="text-xs text-gray-500">• Your highest-scoring submission per question counts</p>
            </div>
            <button onClick={() => setPhase("overview")} className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition">
              Preview Questions →
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  // HEADER (shared for overview + coding)
  const header = (
    <>
      <div className="bg-yellow-500 text-white text-center py-1.5 text-xs font-medium">
        PREVIEW MODE <Link to={`/org/${orgId}/assessments/${assessmentId}`} className="ml-3 underline">← Exit</Link>
      </div>
      <div className="bg-gray-900 text-white px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {phase === "coding" && <button onClick={() => setPhase("overview")} className="text-gray-300 hover:text-white text-sm">← Overview</button>}
          {phase === "coding" && <span className="font-bold">Q{currentIndex + 1}. {curQ?.title}</span>}
          {phase === "coding" && <span className="text-xs bg-white/20 px-2 py-0.5 rounded">{curQ?.marks} marks</span>}
          {phase === "overview" && <span className="font-bold">Assessment Overview</span>}
          {a.clipboardRestricted && <span className="text-[10px] bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded">📋 Restricted</span>}
          {a.tabSwitchDetection && <span className="text-[10px] bg-yellow-500/20 text-yellow-300 px-1.5 py-0.5 rounded">👁 Monitored</span>}
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-400">0/{questions.length} submitted</span>
          <span className="font-mono text-green-400 font-bold">{String(effectiveDurationMinutes(a)).padStart(2, "0")}:00</span>
          <button className="bg-red-500 text-white px-3 py-1 rounded text-xs font-semibold opacity-50 cursor-not-allowed">Finish</button>
        </div>
      </div>
    </>
  )

  // OVERVIEW SCREEN
  if (phase === "overview") return (
    <div className="h-screen flex flex-col">
      {header}
      <div className="flex-1 bg-gray-50 p-6">
        <div className="max-w-3xl mx-auto">
          <div className="grid gap-3">
            {questions.map((q: any, i: number) => (
              <div key={i} onClick={() => { setCurrentIndex(i); setPhase("coding") }}
                className="bg-white border rounded-lg p-4 flex justify-between items-center cursor-pointer hover:shadow-md hover:border-blue-300 transition">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-500">{i + 1}</span>
                  <div>
                    <p className="font-medium text-gray-800">{q.title}</p>
                    <span className={`text-xs px-2 py-0.5 rounded ${q.difficulty === "easy" ? "bg-green-100 text-green-700" : q.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{q.difficulty}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-600">{q.marks} marks</span>
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">Not submitted</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
            <p className="text-sm text-blue-700">Total: <strong>{data.totalMarks} marks</strong> across <strong>{questions.length} questions</strong></p>
          </div>
        </div>
      </div>
    </div>
  )

  // CODING SCREEN
  return (
    <div className="h-screen flex flex-col">
      {header}
      <div className="flex-1 flex overflow-hidden">
        {/* Question nav sidebar */}
        <div className="w-12 bg-white border-r flex flex-col items-center py-2 gap-1">
          <button onClick={() => setPhase("overview")} className="w-9 h-9 rounded text-xs font-bold bg-gray-100 text-gray-500 hover:bg-blue-100 mb-1">All</button>
          {questions.map((_: any, i: number) => (
            <button key={i} onClick={() => setCurrentIndex(i)}
              className={`w-9 h-9 rounded text-xs font-bold ${currentIndex === i ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-blue-100"}`}>
              {i + 1}
            </button>
          ))}
        </div>

        {/* Question panel */}
        <div className="w-[45%] border-r overflow-y-auto p-6">
          <h2 className="text-xl font-bold mb-2">Q{currentIndex + 1}. {curQ?.title}</h2>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-semibold">{curQ?.marks} marks</span>
            <span className={`text-xs px-2 py-0.5 rounded ${curQ?.difficulty === "easy" ? "bg-green-100 text-green-700" : curQ?.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{curQ?.difficulty}</span>
          </div>
          <p className="whitespace-pre-wrap text-gray-800 leading-relaxed">{curQ?.statement}</p>
        </div>

        {/* Code panel */}
        <div className="flex-1 flex flex-col">
          <div className="bg-gray-50 px-4 py-2 flex items-center gap-3 border-b">
            <select value={language} onChange={e => setLanguage(e.target.value)} className="border px-2 py-1 rounded text-sm">
              <option value="python">Python 3.14</option>
              <option value="javascript">Node.js 24</option>
              <option value="typescript">TypeScript (Deno)</option>
              <option value="cpp">C++ (G++ 15)</option>
              <option value="c">C (GCC 15)</option>
              <option value="java">Java (OpenJDK 25)</option>
              <option value="csharp">C# (.NET 10)</option>
              <option value="go">Go 1.26</option>
              <option value="rust">Rust 1.93</option>
              <option value="php">PHP 8.5</option>
            </select>
            <span className="text-xs text-gray-400">Preview only — code cannot be run</span>
          </div>
          <div className="flex-1 bg-gray-900 p-4 font-mono text-sm text-gray-300 overflow-auto whitespace-pre">
{starterCode}
          </div>
          <div className="border-t bg-white">
            <div className="flex border-b">
              <button className="flex-1 px-3 py-2 text-xs text-center bg-white font-semibold border-b-2 border-blue-500 text-gray-800">Run Examples</button>
              <button className="flex-1 px-3 py-2 text-xs text-center bg-gray-50 text-gray-400 cursor-not-allowed">Custom Input</button>
              <button className="flex-1 px-3 py-2 text-xs text-center bg-gray-50 text-gray-400 cursor-not-allowed">Submit</button>
            </div>
            <div className="p-3">
              <button disabled className="bg-gray-400 text-white px-4 py-1.5 rounded text-sm opacity-50 cursor-not-allowed">▶ Run Examples</button>
              <span className="ml-3 text-xs text-gray-400">Disabled in preview mode</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
