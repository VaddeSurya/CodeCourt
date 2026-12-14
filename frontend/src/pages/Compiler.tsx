import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { runCode } from "../services/api"
import { useAuth } from "../context/AuthContext"
import CodeEditor from "../components/CodeEditor"
import LanguageSelector from "../components/LanguageSelector"

const DEFAULT_CODE: Record<string, string> = {
  python: "# Write your Python code here\nprint('Hello World')\n",
  javascript: "// Write your JavaScript code here\nconsole.log('Hello World')\n",
  typescript: "// Write your TypeScript code here\nconsole.log('Hello World')\n",
  cpp: "// Write your C++ code here\n#include <iostream>\nusing namespace std;\nint main() {\n    cout << \"Hello World\" << endl;\n    return 0;\n}\n",
  c: "// Write your C code here\n#include <stdio.h>\nint main() {\n    printf(\"Hello World\\n\");\n    return 0;\n}\n",
  java: "// Write your Java code here\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello World\");\n    }\n}\n",
  csharp: "// Write your C# code here\nusing System;\nclass Program {\n    static void Main() {\n        Console.WriteLine(\"Hello World\");\n    }\n}\n",
  go: "// Write your Go code here\npackage main\nimport \"fmt\"\nfunc main() {\n    fmt.Println(\"Hello World\")\n}\n",
  rust: "// Write your Rust code here\nfn main() {\n    println!(\"Hello World\");\n}\n",
  php: "<?php\n// Write your PHP code here\necho \"Hello World\\n\";\n",
}

export default function Compiler() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [selectedLanguage, setSelectedLanguage] = useState("python")
  const [code, setCode] = useState(DEFAULT_CODE.python)
  const [input, setInput] = useState("")
  const [output, setOutput] = useState<any>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  function handleLanguageChange(lang: string) { setSelectedLanguage(lang); setCode(DEFAULT_CODE[lang] || "") }

  async function handleRun() {
    if (!user) { navigate("/login"); return }
    setIsRunning(true); setOutput(null); setErrorMessage("")
    try { setOutput(await runCode(code, selectedLanguage, input)) }
    catch { setErrorMessage("Failed to run code") }
    setIsRunning(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Online Compiler</h1>
            <p className="text-gray-500 text-sm mt-1">Python 3.14 · Node.js 24 · TypeScript · C++ (G++ 15) · C · Java (OpenJDK 25) · C# · Go · Rust · PHP</p>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSelector language={selectedLanguage} onChange={handleLanguageChange} />
            <button onClick={() => { setCode(DEFAULT_CODE[selectedLanguage] || ""); setOutput(null) }}
              className="text-sm text-gray-500 hover:text-red-500 border border-gray-300 px-3 py-1.5 rounded-lg transition">Reset</button>
            <button onClick={handleRun} disabled={isRunning || !user}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-1.5 rounded-lg text-sm font-medium transition disabled:opacity-50">
              {isRunning ? "Running..." : "Run Code"}
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <CodeEditor language={selectedLanguage} code={code} onChange={setCode} height="350px" />
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Input</h3>
            <textarea rows={5} value={input} onChange={e => setInput(e.target.value)} placeholder="Enter your input here..."
              className="w-full border border-gray-200 p-3 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-gray-50" />
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Output</h3>
            <div className="border border-gray-200 rounded-lg p-3 bg-gray-900 text-green-400 font-mono text-sm min-h-[130px] max-h-80 overflow-y-auto overflow-x-hidden">
              {output ? (
                <>
                  {output.status !== "ok" && <p className="text-red-400 font-semibold mb-1">{output.status}</p>}
                  <pre className="whitespace-pre-wrap break-words">{output.stdout}</pre>
                  {output.stderr && <pre className="text-red-400 mt-1 whitespace-pre-wrap break-words">{output.stderr}</pre>}
                  <p className="text-gray-500 text-xs mt-3 border-t border-gray-700 pt-2">Execution time: {output.timeMs}ms</p>
                </>
              ) : <p className="text-gray-600">Run your code to see output here.</p>}
            </div>
          </div>
        </div>

        {!user && <div className="mt-4 bg-yellow-50 border border-yellow-200 text-yellow-700 text-sm px-4 py-3 rounded-lg">Please login to run code.</div>}
        {errorMessage && <div className="mt-4 bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg">{errorMessage}</div>}
      </div>
    </div>
  )
}
