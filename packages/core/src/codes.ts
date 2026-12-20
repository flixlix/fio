import type { ModuleType } from "./schema"

const rangePattern =
  /^([A-Za-zÄÖÜäöü]*)(\d+)\s*(?:-|–|—|\.\.|to)\s*([A-Za-zÄÖÜäöü]*)(\d+)$/

export const MAX_BULK = 96

export function expandCodes(input: string): string[] {
  const normalized = input
    .replace(/\s*(-|–|—|\.\.)\s*/g, "$1")
    .replace(/\s+to\s+/gi, "-")
  const tokens = normalized
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean)
  const out: string[] = []
  for (const token of tokens) {
    const m = rangePattern.exec(token)
    if (m) {
      const [, p1 = "", a = "", p2 = "", b = ""] = m
      if (p2 && p2.toLowerCase() !== p1.toLowerCase()) {
        out.push(token)
        continue
      }
      const start = Number(a)
      const end = Number(b)
      const width = a.length > 1 && a.startsWith("0") ? a.length : 0
      const step = start <= end ? 1 : -1
      const count = Math.abs(end - start) + 1
      if (count > MAX_BULK) throw new RangeError(`"${token}" is too many`)
      for (let i = 0; i < count; i++) {
        const n = String(start + i * step).padStart(width, "0")
        out.push(`${p1}${n}`)
      }
    } else {
      out.push(token)
    }
  }
  return out
}

export function expandNumbers(input: string): number[] {
  return expandCodes(input)
    .map((c) => (/^\d+$/.test(c) ? Number(c) : Number.NaN))
    .filter((n) => Number.isInteger(n) && n > 0)
}

export function guessModuleType(code: string): ModuleType {
  const c = code.trim().toUpperCase()
  if (/^(FI|RCD|RCCB|FID|RCBO)/.test(c)) return "rcd"
  if (/^(Q|HS|MAIN|SLS|HAS)\d*$/.test(c)) return "main"
  if (/^(SPD|ÜSS|USS|SPS|ZS|TS|K|KL)\d*$/.test(c)) return "other"
  return "breaker"
}

export function defaultUnits(type: ModuleType): number {
  if (type === "rcd") return 2
  if (type === "main") return 3
  return 1
}

export function defaultRating(type: ModuleType): string {
  if (type === "breaker") return "B16"
  if (type === "rcd") return "40 A 30 mA"
  if (type === "main") return "63 A"
  return ""
}

export function splitCode(code: string): { prefix: string; n: number | null } {
  const m = /^(.*?)(\d+)$/.exec(code.trim())
  if (!m) return { prefix: code.trim(), n: null }
  return { prefix: m[1] ?? "", n: Number(m[2]) }
}

export function nextCode(existing: string[], prefix = "F"): string {
  let max = 0
  const p = prefix.toUpperCase()
  for (const code of existing) {
    const s = splitCode(code)
    if (s.prefix.toUpperCase() === p && s.n !== null) max = Math.max(max, s.n)
  }
  return `${prefix}${max + 1}`
}

export function compareCodes(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
}

export const commonRatings = [
  "B6",
  "B10",
  "B13",
  "B16",
  "B20",
  "B25",
  "B32",
  "C16",
  "C20",
  "C32",
  "3×B16",
  "3×B20",
  "40 A 30 mA",
  "63 A 30 mA",
  "63 A",
] as const
