import { isUnplaced } from "./site-entries"
import { NO_ROOM } from "./site-index"
import { joinWords } from "./position"
import type { PanelIndex } from "./site-types"
import type { IndexEntry, PanelSwitch, SiteIndex } from "./site-index"
import { normalizeText } from "./text"

export type SearchResult = {
  sw: PanelSwitch
  hits: IndexEntry[]
  direct: boolean
}

const STOP_WORDS = new Set(
  "a an and the of for to in on at my which what whats where when breaker breakers fuse fuses circuit switch switching off turn do does i im is it need want work working change replace how can from with goes go dark should mount install fix there this that me we".split(
    " "
  )
)

const CODE_TOKEN = /^[a-z]{1,4}\d+(?:~\d+)?$/u
const MIN_PLURAL_LENGTH = 4

export function indexPanelOf(index: SiteIndex, sw: PanelSwitch) {
  return index.panels.find((p) => p.panel.id === sw.panelId) ?? null
}

export function resolveSwitch(index: SiteIndex, key: string) {
  return index.byKey.get(key.trim().toUpperCase()) ?? null
}

function tokenize(query: string) {
  return normalizeText(query)
    .replaceAll(/[?!.,;:]/gu, " ")
    .split(/\s+/u)
    .filter((t) => t !== "" && !STOP_WORDS.has(t))
}

function matches(entry: IndexEntry, token: string) {
  if (CODE_TOKEN.test(token)) return entry.words.includes(token)
  if (entry.haystack.includes(token)) return true
  return (
    token.length >= MIN_PLURAL_LENGTH &&
    token.endsWith("s") &&
    entry.haystack.includes(token.slice(0, -1))
  )
}

function directResults(index: SiteIndex, query: string, tokens: string[]) {
  const results = new Map<string, SearchResult>()
  const codes = tokens.filter((t) => CODE_TOKEN.test(t))
  for (const code of [query, ...codes]) {
    const sw = resolveSwitch(index, code)
    if (sw && !results.has(sw.key)) {
      results.set(sw.key, { sw, hits: [], direct: true })
    }
  }
  return results
}

function scoredEntries(index: SiteIndex, tokens: string[]) {
  return index.entries.map((entry) => ({
    entry,
    score: tokens.filter((t) => matches(entry, t)).length,
  }))
}

function addHit(results: Map<string, SearchResult>, entry: IndexEntry) {
  const { sw } = entry
  const existing = results.get(sw.key)
  if (existing) existing.hits.push(entry)
  else results.set(sw.key, { sw, hits: [entry], direct: false })
}

export function searchSite(
  index: SiteIndex,
  query: string,
  { loose = false }: { loose?: boolean } = {}
): SearchResult[] {
  const tokens = tokenize(query)
  const results = directResults(index, query, tokens)
  const textTokens = tokens.filter(
    (t) => !CODE_TOKEN.test(t) || !resolveSwitch(index, t)
  )
  if (textTokens.length > 0) {
    const scored = scoredEntries(index, textTokens)
    const best = Math.max(0, ...scored.map((s) => s.score))
    const fallback = loose && results.size === 0 && best > 0
    for (const { entry, score } of scored) {
      if (score === textTokens.length || (fallback && score === best)) {
        addHit(results, entry)
      }
    }
  }
  const order = new Map(index.switches.map((m, i) => [m.key, i]))
  return [...results.values()].toSorted(
    (a, b) =>
      Number(b.direct) - Number(a.direct) ||
      (order.get(a.sw.key) ?? 0) - (order.get(b.sw.key) ?? 0)
  )
}

export function entriesForRoom(index: SiteIndex, roomId: string) {
  if (roomId === NO_ROOM.id) {
    return index.entries.filter((e) => isUnplaced(e, index.roomById))
  }
  return index.entries.filter((e) => e.roomId === roomId)
}

export function protectsRange(rcd: PanelSwitch, panel: PanelIndex) {
  const breakers = panel.switches.filter((m) => m.type === "breaker")
  const behind = new Set(rcd.protects.map((m) => m.id))
  const runs: string[][] = [[]]
  for (const m of breakers) {
    if (behind.has(m.id)) runs.at(-1)?.push(m.code)
    else runs.push([])
  }
  return joinWords(
    runs.flatMap((run) =>
      run.length > 2 ? [`${run[0] ?? ""} to ${run.at(-1) ?? ""}`] : run
    )
  )
}

export function locationOf(m: PanelSwitch) {
  return `Row ${m.row}, slot ${m.slot}`
}
