interface Props {
  timeLeft: string
  timeLeftSecs: number
  submittedCount: number
  totalQuestions: number
  onFinish: () => void
  leftContent?: React.ReactNode
  statusBadge?: React.ReactNode
}

export default function AssessmentHeader({ timeLeft, timeLeftSecs, submittedCount, totalQuestions, onFinish, leftContent, statusBadge }: Props) {
  const timerColor = timeLeftSecs <= 300 ? "text-red-400 animate-pulse" : timeLeftSecs <= 600 ? "text-yellow-400" : "text-green-400"
  return (
    <div className="bg-gray-800 text-white px-6 py-3 flex justify-between items-center shrink-0">
      <div className="flex items-center gap-4">
        {leftContent}
        {statusBadge}
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs text-gray-400">{submittedCount}/{totalQuestions} submitted</span>
        <span className={`font-mono text-lg ${timerColor}`}>{timeLeft}</span>
        <button onClick={onFinish} className="bg-red-500 px-4 py-1.5 rounded text-sm hover:bg-red-600">Finish</button>
      </div>
    </div>
  )
}
