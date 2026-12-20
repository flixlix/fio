import type { ModuleType } from "./schema"

const rangePattern =
  /^(?<prefix>[A-Za-zÄÖÜäöü]*)(?<start>\d+)\s*(?:-|–|—|\.\.|to)\s*(?<endPrefix>[A-Za-zÄÖÜäöü]*)(?<end>\d+)$/u

export const MAX_BULK = 96

type RangeParts = { prefix: string; a: string; b: string }

function rangeParts(token: string): RangeParts | null {
  const groups = rangePattern.exec(token)?.groups
  if (!groups) return null
  const { prefix = "", start = "", endPrefix = "", end = "" } = groups
  const samePrefix =
    !endPrefix || endPrefix.toLowerCase() === prefix.toLowerCase()
  return samePrefix ? { prefix, a: start, b: end } : null
}

function expandRange(token: string): string[] {
  const parts = rangeParts(token)
  if (!parts) return [token]
  const { prefix, a, b } = parts
  const start = Number(a)
  const end = Number(b)
  const width = a.length > 1 && a.startsWith("0") ? a.length : 0
  const step = start <= end ? 1 : -1
  const count = Math.abs(end - start) + 1
  if (count > MAX_BULK) throw new RangeError(`"${token}" is too many`)
  return Array.from(
    { length: count },
    (_, i) => `${prefix}${String(start + i * step).padStart(width, "0")}`
  )
}

export function expandCodes(input: string): string[] {
  return input
    .replaceAll(/\s*(?<dash>-|–|—|\.\.)\s*/gu, "$<dash>")
    .replaceAll(/\s+to\s+/giu, "-")
    .split(/[\s,;]+/u)
    .map((t) => t.trim())
    .filter(Boolean)
    .flatMap((token) => expandRange(token))
}

export function expandNumbers(input: string): number[] {
  return expandCodes(input)
    .map((c) => (/^\d+$/u.test(c) ? Number(c) : Number.NaN))
    .filter((n) => Number.isInteger(n) && n > 0)
}

export function guessModuleType(code: string): ModuleType {
  const c = code.trim().toUpperCase()
  if (/^(?:FI|RCD|RCCB|FID|RCBO)/u.test(c)) return "rcd"
  if (/^(?:Q|HS|MAIN|SLS|HAS)\d*$/u.test(c)) return "main"
  if (/^(?:SPD|ÜSS|USS|SPS|ZS|TS|K|KL)\d*$/u.test(c)) return "other"
  return "breaker"
}

const units: Record<ModuleType, number> = {
  breaker: 1,
  rcd: 2,
  main: 3,
  other: 1,
}

export function defaultUnits(type: ModuleType): number {
  return units[type]
}

const ratings: Record<ModuleType, string> = {
  breaker: "B16",
  rcd: "40 A 30 mA",
  main: "63 A",
  other: "",
}

export function defaultRating(type: ModuleType): string {
  return ratings[type]
}

export function splitCode(code: string): { prefix: string; n: number | null } {
  const groups = /^(?<prefix>.*?)(?<n>\d+)$/u.exec(code.trim())?.groups
  if (!groups) return { prefix: code.trim(), n: null }
  const { prefix = "", n = "" } = groups
  return { prefix, n: Number(n) }
}

export function nextCode(existing: string[], prefix = "F"): string {
  const p = prefix.toUpperCase()
  const used = existing
    .map((code) => splitCode(code))
    .filter((s) => s.prefix.toUpperCase() === p)
    .map((s) => s.n ?? 0)
  return `${prefix}${Math.max(0, ...used) + 1}`
}

const collator = new Intl.Collator([], { numeric: true, sensitivity: "base" })

export function compareCodes(a: string, b: string): number {
  return collator.compare(a, b)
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
