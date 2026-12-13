interface CaseResult { position: number; hidden: boolean; passed: boolean; status: string; input?: string; expected?: string; stdout?: string; stderr?: string }

export default function TestCaseResults({ cases, title = "Results" }: { cases: CaseResult[]; title?: string }) {
  return (
    <div className="mt-4">
      {title && <h4 className="font-semibold mb-2">{title}</h4>}
      {cases.map((c) => (
        <div key={c.position} className={`p-3 mt-2 rounded text-sm ${c.passed ? "bg-green-100" : "bg-red-100"}`}>
          <strong>Case {c.position}: {c.status}</strong>
          {!c.hidden && (
            <div className="mt-1 space-y-1">
              <div>
                <strong>Input:</strong>
                <pre className="mt-1 p-2 bg-white/60 rounded whitespace-pre-wrap break-words max-h-40 overflow-y-auto overflow-x-hidden">{c.input}</pre>
              </div>
              <div>
                <strong>Expected:</strong>
                <pre className="mt-1 p-2 bg-white/60 rounded whitespace-pre-wrap break-words max-h-40 overflow-y-auto overflow-x-hidden">{c.expected?.replace(/\\n/g, "\n")}</pre>
              </div>
              <div>
                <strong>Your Output:</strong>
                <pre className="mt-1 p-2 bg-white/60 rounded whitespace-pre-wrap break-words max-h-40 overflow-y-auto overflow-x-hidden">{c.stdout}</pre>
              </div>
              {c.stderr && (
                <div className="text-red-600">
                  <strong>Error:</strong>
                  <pre className="mt-1 p-2 bg-white/60 rounded whitespace-pre-wrap break-words max-h-40 overflow-y-auto overflow-x-hidden">{c.stderr}</pre>
                </div>
              )}
            </div>
          )}
          {c.hidden && <span className="ml-2 text-gray-500">(hidden test case)</span>}
        </div>
      ))}
    </div>
  )
}
