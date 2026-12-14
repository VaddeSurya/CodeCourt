export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString()
}

export function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString()
}

export function formatScore(score: number, total: number): string {
  return `${Math.round(score * 100) / 100} / ${total}`
}

// For a "Fixed Window" assessment, the real exam length comes from windowStart/windowEnd,
// not the stored duration_minutes field (which defaults to 60 and is never actually set for
// Fixed mode). This computes the duration that should be DISPLAYED for a not-yet-started
// assessment: the full window length for Fixed mode, or the stored duration otherwise.
// Accepts either camelCase or snake_case field names since different endpoints use either.
export function effectiveDurationMinutes(a: {
  durationMinutes?: number; duration_minutes?: number
  scheduleMode?: string; schedule_mode?: string
  windowStart?: string | null; window_start?: string | null
  windowEnd?: string | null; window_end?: string | null
}): number {
  const scheduleMode = a.scheduleMode ?? a.schedule_mode
  const windowStart = a.windowStart ?? a.window_start
  const windowEnd = a.windowEnd ?? a.window_end
  if (scheduleMode === "fixed" && windowStart && windowEnd) {
    return Math.round((new Date(windowEnd).getTime() - new Date(windowStart).getTime()) / 60000)
  }
  return (a.durationMinutes ?? a.duration_minutes) as number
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
