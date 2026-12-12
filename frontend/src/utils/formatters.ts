export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString()
}

export function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString()
}

export function formatScore(score: number, total: number): string {
  return `${Math.round(score * 100) / 100} / ${total}`
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}
