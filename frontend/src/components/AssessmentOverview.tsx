interface Props {
  questions: any[]
  submittedResults: Record<number, any>
  hasDraft: (index: number) => boolean
  totalMarks: number
  onSelect: (index: number) => void
}

export default function AssessmentOverview({ questions, submittedResults, hasDraft, totalMarks, onSelect }: Props) {
  const submittedCount = Object.keys(submittedResults).length
  const remaining = questions.length - submittedCount

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-50">
      <div className="max-w-2xl w-full px-6">
        <h1 className="text-2xl font-bold text-center mb-2">Assessment Overview</h1>
        <div className="flex justify-center gap-6 text-sm text-gray-500 mb-6">
          <span>{questions.length} Questions</span>
          <span>{totalMarks} Total Marks</span>
          <span>{submittedCount} Submitted</span>
          <span className={remaining > 0 ? "text-red-500 font-medium" : "text-green-600"}>{remaining} Remaining</span>
        </div>
        <div className="border rounded-lg overflow-hidden bg-white mb-6">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
                <th className="px-4 py-3 w-12">#</th>
                <th className="px-4 py-3">Question</th>
                <th className="px-4 py-3 w-24 text-center">Marks</th>
                <th className="px-4 py-3 w-24 text-center">Difficulty</th>
                <th className="px-4 py-3 w-24 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((q: any, i: number) => {
                const diff = q.Question?.difficulty || "easy"
                const diffStyle = diff === "easy" ? "bg-green-100 text-green-700" : diff === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"
                const sr = submittedResults[i]
                const draft = hasDraft(i)
                return (
                  <tr key={q.id} className="border-t hover:bg-blue-50 cursor-pointer" onClick={() => onSelect(i)}>
                    <td className="px-4 py-3 text-gray-400 font-medium">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{q.Question?.title}</td>
                    <td className="px-4 py-3 text-center font-semibold">{q.marks}</td>
                    <td className="px-4 py-3 text-center"><span className={`text-xs px-2 py-0.5 rounded ${diffStyle}`}>{diff}</span></td>
                    <td className="px-4 py-3 text-center">
                      {sr ? (
                        <span className={`text-xs font-semibold ${sr.verdict === "accepted" ? "text-green-600" : "text-orange-500"}`}>
                          {sr.verdict === "accepted" ? "✓ Solved" : sr.passedCount + "/" + sr.totalCount}
                        </span>
                      ) : draft ? (
                        <span className="text-xs text-yellow-600 font-medium">Draft</span>
                      ) : <span className="text-xs text-gray-400">Not attempted</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-center text-sm text-gray-400">Click any question to start solving</p>
      </div>
    </div>
  )
}
