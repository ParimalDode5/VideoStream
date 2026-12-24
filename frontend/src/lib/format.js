/**
 * Format duration in seconds (float or int) into mm:ss or h:mm:ss.
 */
export function formatDuration(seconds) {
  if (!seconds || Number.isNaN(Number(seconds))) return "0:00"
  const total = Math.floor(Number(seconds))
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }
  return `${mins}:${String(secs).padStart(2, "0")}`
}

/**
 * Format view count compactly (e.g. 1.2K, 3.4M).
 */
export function formatViews(views) {
  const num = Number(views || 0)
  if (num < 1000) return `${num} view${num === 1 ? "" : "s"}`
  if (num < 1_000_000) return `${(num / 1000).toFixed(num >= 10_000 ? 0 : 1)}K views`
  if (num < 1_000_000_000) return `${(num / 1_000_000).toFixed(1)}M views`
  return `${(num / 1_000_000_000).toFixed(1)}B views`
}

/**
 * Format ISO date string as relative time (e.g. "3 days ago").
 */
export function formatTimeAgo(dateString) {
  if (!dateString) return ""
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return ""

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSeconds < 60) return "Just now"

  const intervals = [
    { label: "year", seconds: 31536000 },
    { label: "month", seconds: 2592000 },
    { label: "week", seconds: 604800 },
    { label: "day", seconds: 86400 },
    { label: "hour", seconds: 3600 },
    { label: "minute", seconds: 60 },
  ]

  for (const interval of intervals) {
    const count = Math.floor(diffSeconds / interval.seconds)
    if (count >= 1) {
      return `${count} ${interval.label}${count > 1 ? "s" : ""} ago`
    }
  }
  return "Just now"
}

/**
 * Safely extract owner object whether backend returns an array (from $lookup) or object.
 */
export function normalizeOwner(owner) {
  if (!owner) return null
  return Array.isArray(owner) ? owner[0] || null : owner
}
