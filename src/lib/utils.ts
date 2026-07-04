import { type ClassValue } from "./cn-types"

// Tiny classnames helper (clsx-style) so we avoid an extra dependency.
export function cn(...inputs: ClassValue[]): string {
  const out: string[] = []
  const walk = (val: ClassValue) => {
    if (!val) return
    if (typeof val === "string" || typeof val === "number") {
      out.push(String(val))
    } else if (Array.isArray(val)) {
      val.forEach(walk)
    } else if (typeof val === "object") {
      for (const key in val) {
        if ((val as Record<string, unknown>)[key]) out.push(key)
      }
    }
  }
  inputs.forEach(walk)
  return out.join(" ")
}

// Amounts are in Central African CFA francs (FCFA / XAF), which has no minor
// unit. Rendered as e.g. "45 000 FCFA". Uses a non-breaking space ( ) so
// the amount never wraps mid-number across lines.
export function formatCurrency(amount: number): string {
  const grouped = Math.round(amount || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ")
  return `${grouped} FCFA`
}

export function formatDate(date: string | Date): string {
  if (!date) return "-"
  const d = typeof date === "string" ? new Date(date) : date
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function nightsBetween(start: string, end: string): number {
  const s = new Date(start).getTime()
  const e = new Date(end).getTime()
  const diff = Math.ceil((e - s) / (1000 * 60 * 60 * 24))
  return diff > 0 ? diff : 0
}

export function initials(name: string): string {
  return (name || "?")
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function timeAgo(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000)
  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days > 1 ? "s" : ""} ago`
}
