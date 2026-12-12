interface Props {
  questions: any[]
  currentIndex: number
  submittedResults: Record<number, any>
  hasDraft: (index: number) => boolean
  onSelect: (index: number) => void
}

export default function QuestionNav({ questions, currentIndex, submittedResults, hasDraft, onSelect }: Props) {
  return (
    <div className="w-16 bg-gray-100 border-r flex flex-col items-center py-4 gap-2 shrink-0 overflow-y-auto">
      <button onClick={() => onSelect(-1)} className="w-10 h-10 rounded text-xs font-medium bg-white border text-gray-600 hover:bg-gray-200 mb-2">All</button>
      {questions.map((q: any, i: number) => {
        const sr = submittedResults[i]
        const draft = hasDraft(i)
        const bg = i === currentIndex ? "bg-blue-600 text-white"
          : sr?.verdict === "accepted" ? "bg-green-500 text-white"
          : sr ? "bg-orange-400 text-white"
          : draft ? "bg-yellow-400 text-white"
          : "bg-white border text-gray-600 hover:bg-gray-200"
        return (
          <div key={i} className="text-center">
            <button onClick={() => onSelect(i)} className={`w-10 h-10 rounded text-sm font-medium ${bg}`}>{i + 1}</button>
            <p className="text-[10px] text-gray-400 mt-0.5">{q.marks}m</p>
            {sr && <p className="text-[9px] text-gray-400">{sr.passedCount}/{sr.totalCount}</p>}
            {!sr && draft && <p className="text-[9px] text-yellow-500">draft</p>}
          </div>
        )
      })}
    </div>
  )
}
