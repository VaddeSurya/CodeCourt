const styles: Record<string, string> = {
  easy: "bg-green-100 text-green-700",
  medium: "bg-yellow-100 text-yellow-700",
  hard: "bg-red-100 text-red-700",
}

export default function DifficultyBadge({ difficulty }: { difficulty: string }) {
  return <span className={`text-sm px-2 py-1 rounded ${styles[difficulty] || ""}`}>{difficulty}</span>
}
