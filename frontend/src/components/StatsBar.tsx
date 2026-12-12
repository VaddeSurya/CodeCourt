interface StatsBarProps {
  solved: number
  attempted: number
  submissions: number
  userName: string
}

export default function StatsBar({ solved, attempted, submissions, userName }: StatsBarProps) {
  return (
    <div className="mb-6">
      <p className="text-sm text-gray-500 mb-3">
        Hello, <span className="font-semibold text-gray-800">{userName}</span>
      </p>
      <div className="grid grid-cols-3 gap-4">
        <StatBox value={solved} label="Problems Solved" color="green" />
        <StatBox value={attempted} label="Problems Attempted" color="blue" />
        <StatBox value={submissions} label="Total Submissions" color="gray" />
      </div>
    </div>
  )
}

function StatBox({ value, label, color }: { value: number; label: string; color: string }) {
  const styles: Record<string, string> = {
    green: "bg-green-50 border-green-200 text-green-700",
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    gray: "bg-gray-50 border-gray-200 text-gray-700",
  }
  const labelStyles: Record<string, string> = {
    green: "text-green-600",
    blue: "text-blue-600",
    gray: "text-gray-600",
  }
  return (
    <div className={`border rounded-lg p-4 text-center ${styles[color]}`}>
      <p className="text-3xl font-bold">{value}</p>
      <p className={`text-xs mt-1 ${labelStyles[color]}`}>{label}</p>
    </div>
  )
}
