interface CaseResult { position: number; hidden: boolean; passed: boolean; status: string; input?: string; expected?: string; stdout?: string; stderr?: string }

export default function TestCaseResults({ cases, title = "Results" }: { cases: CaseResult[]; title?: string }) {
  return (
    <div className="mt-4">
      {title && <h4 className="font-semibold mb-2">{title}</h4>}
      {cases.map((c) => (
        <div key={c.position} className={`p-3 mt-2 rounded text-sm ${c.passed ? "bg-green-100" : "bg-red-100"}`}>
          <strong>Case {c.position}: {c.status}</strong>
          {!c.hidden && (
            <div className="mt-1">
              <div><strong>Input:</strong> <code>{c.input}</code></div>
              <div><strong>Expected:</strong> <pre className="inline">{c.expected?.replace(/\\n/g, "\n")}</pre></div>
              <div><strong>Your Output:</strong> <code>{c.stdout}</code></div>
              {c.stderr && <div className="text-red-600"><strong>Error:</strong> <code>{c.stderr}</code></div>}
            </div>
          )}
          {c.hidden && <span className="ml-2 text-gray-500">(hidden test case)</span>}
        </div>
      ))}
    </div>
  )
}
