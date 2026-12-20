import { mkdirSync } from "node:fs"
import path from "node:path"

import { diffImages } from "./diff"
import type { DiffResult } from "./diff"
import type { Findings, Shot, SideResult } from "./types"
import { variantName } from "./types"

export const shiftLimit = 0.1

export type Screen = {
  id: string
  after: Shot
  before: Shot | null
  diff: (DiffResult & { file: string }) | null
}

export type Regression = { id: string; kind: string; detail: string }

export type Verdict = {
  verdict: "Accept" | "Refuse"
  screens: Screen[]
  changed: Screen[]
  unchanged: number
  regressions: Regression[]
  fresh: Record<keyof Findings | "flows", number>
}

const listKinds = ["console", "requests", "overflow", "a11y", "links"] as const

function ruleOf(item: string) {
  return item.replace(/ \(\d+\)$/u, "")
}

function fresh(after: readonly string[], before: readonly string[] | null) {
  const seen = new Set((before ?? []).map((item) => ruleOf(item)))
  return after.filter((item) => !seen.has(ruleOf(item)))
}

function shotRegressions(screen: Screen): Regression[] {
  const { after, before } = screen
  const lists = listKinds.flatMap((kind) =>
    fresh(after.findings[kind], before?.findings[kind] ?? null).map(
      (detail) => ({ id: screen.id, kind, detail })
    )
  )
  const shifted =
    after.findings.layoutShift > shiftLimit &&
    (before?.findings.layoutShift ?? 0) <= shiftLimit
  return shifted
    ? [
        ...lists,
        {
          id: screen.id,
          kind: "layout shift",
          detail: String(after.findings.layoutShift),
        },
      ]
    : lists
}

function failureRegressions(
  after: SideResult,
  before: SideResult | null
): Regression[] {
  const failedBefore = new Set(
    before?.failures.map((f) => `${f.flow}/${variantName(f.variant)}`)
  )
  return after.failures
    .filter((f) => !failedBefore.has(`${f.flow}/${variantName(f.variant)}`))
    .map((f) => ({
      id: `${variantName(f.variant)}/${f.flow}`,
      kind: "flow",
      detail: f.error,
    }))
}

function newCounts(regressions: readonly Regression[]): Verdict["fresh"] {
  const count = (kind: string) =>
    regressions.filter((r) => r.kind === kind).length
  return {
    console: count("console"),
    requests: count("requests"),
    overflow: count("overflow"),
    layoutShift: count("layout shift"),
    a11y: count("a11y"),
    links: count("links"),
    flows: count("flow"),
  }
}

type Pairing = { diffDir: string; tolerance: number }

function pair(
  after: Shot,
  before: Shot | null,
  { diffDir, tolerance }: Pairing
): Screen {
  if (!before) return { id: after.id, after, before, diff: null }
  const file = path.join(diffDir, `${after.id.replaceAll("/", "__")}.png`)
  return {
    id: after.id,
    after,
    before,
    diff: {
      ...diffImages(before.file, after.file, { out: file, tolerance }),
      file,
    },
  }
}

function distinct(screens: readonly Screen[]) {
  const shown = new Set<string>()
  return screens.filter((s) => {
    const key = `${variantName(s.after.variant)} ${s.after.path}`
    if (shown.has(key)) return false
    shown.add(key)
    return true
  })
}

export function judge(
  after: SideResult,
  before: SideResult | null,
  options: { diffDir: string; tolerance: number }
): Verdict {
  mkdirSync(options.diffDir, { recursive: true })
  const beforeById = new Map(before?.shots.map((s) => [s.id, s]))
  const screens = after.shots.map((shot) =>
    pair(shot, before ? (beforeById.get(shot.id) ?? null) : null, options)
  )
  const changed = before
    ? distinct(
        screens.filter((s) => s.before === null || s.diff?.changed === true)
      )
    : []
  const regressions = [
    ...screens.flatMap((s) => shotRegressions(s)),
    ...failureRegressions(after, before),
  ]
  return {
    verdict: regressions.length === 0 ? "Accept" : "Refuse",
    screens,
    changed,
    unchanged: screens.length - changed.length,
    regressions,
    fresh: newCounts(regressions),
  }
}
