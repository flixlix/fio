import { isUnplaced } from "./site-entries"
import { NO_ROOM, portKey } from "./site-index"
import type { IndexEntry, PanelModule, PortView, SiteIndex } from "./site-index"
import { normalizeText } from "./text"

export type SiteItem =
  | { type: "module"; key: string; module: PanelModule }
  | {
      type: "port"
      key: string
      n: number
      port: PortView | null
      cabinetId: string
    }

export type SearchResult = {
  item: SiteItem
  hits: IndexEntry[]
  direct: boolean
}

const STOP_WORDS = new Set(
  "a an and the of for to in on at my which what whats where when breaker breakers fuse fuses circuit switch switching off turn do does i im is it need want work working change replace how can from with goes go dark should mount install fix there this that me we".split(
    " "
  )
)

const CODE_TOKEN = /^[a-z]{1,4}\d+(?:~\d+)?$/u
const PORT_KEY = /^P(?:ORT)?\s*(?<n>\d+)(?:~(?<cabinet>\d+))?$/u
const MIN_PLURAL_LENGTH = 4

export function indexPanelOf(index: SiteIndex, module: PanelModule) {
  return index.panels.find((p) => p.panel.id === module.panelId) ?? null
}

export function indexCabinetOf(index: SiteIndex, cabinetId: string) {
  return index.cabinets.find((c) => c.cabinet.id === cabinetId) ?? null
}

function resolvePort(index: SiteIndex, code: string): SiteItem | null {
  const groups = PORT_KEY.exec(code)?.groups
  if (!groups) return null
  const n = Number(groups["n"])
  const cabinet = index.cabinets[Number(groups["cabinet"] ?? 1) - 1]
  if (!cabinet || n < 1 || n > cabinet.portCount) return null
  return {
    type: "port",
    key: portKey(n, cabinet.ordinal),
    n,
    port: cabinet.portByN.get(n) ?? null,
    cabinetId: cabinet.cabinet.id,
  }
}

export function resolveItem(index: SiteIndex, key: string): SiteItem | null {
  const code = key.trim().toUpperCase()
  if (code === "") return null
  const module = index.byKey.get(code)
  if (module) return { type: "module", key: module.key, module }
  return resolvePort(index, code)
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

function entryItem(entry: IndexEntry): SiteItem | null {
  if (entry.module) {
    return { type: "module", key: entry.module.key, module: entry.module }
  }
  if (!entry.port) return null
  return {
    type: "port",
    key: entry.port.key,
    n: entry.port.n,
    port: entry.port,
    cabinetId: entry.port.cabinetId,
  }
}

function directResults(index: SiteIndex, query: string, tokens: string[]) {
  const results = new Map<string, SearchResult>()
  const codes = tokens.filter((t) => CODE_TOKEN.test(t))
  for (const code of [query, ...codes]) {
    const item = resolveItem(index, code)
    if (item && !results.has(item.key)) {
      results.set(item.key, { item, hits: [], direct: true })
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
  const item = entryItem(entry)
  if (!item) return
  const existing = results.get(item.key)
  if (existing) existing.hits.push(entry)
  else results.set(item.key, { item, hits: [entry], direct: false })
}

function panelOrder(index: SiteIndex) {
  const order = new Map<string, number>()
  for (const [i, m] of index.modules.entries()) order.set(m.key, i)
  for (const [i, p] of index.ports.entries()) {
    order.set(p.key, index.modules.length + i)
  }
  return order
}

export function searchSite(
  index: SiteIndex,
  query: string,
  { loose = false }: { loose?: boolean } = {}
): SearchResult[] {
  const tokens = tokenize(query)
  const results = directResults(index, query, tokens)
  const textTokens = tokens.filter(
    (t) => !CODE_TOKEN.test(t) || !resolveItem(index, t)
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
  const order = panelOrder(index)
  return [...results.values()].toSorted(
    (a, b) =>
      Number(b.direct) - Number(a.direct) ||
      (order.get(a.item.key) ?? 0) - (order.get(b.item.key) ?? 0)
  )
}

export function entriesForRoom(index: SiteIndex, roomId: string) {
  if (roomId === NO_ROOM.id) {
    return index.entries.filter((e) => isUnplaced(e, index.roomById))
  }
  return index.entries.filter((e) => e.roomId === roomId)
}

export function protectsRange(rcd: PanelModule, index: SiteIndex) {
  const list = rcd.protects
  const [head] = list
  const tail = list.at(-1)
  if (!head || !tail) return ""
  if (list.length <= 2) return list.map((m) => m.code).join(" and ")
  const breakers = index.breakers.filter((m) => m.panelId === rcd.panelId)
  const first = breakers.indexOf(head)
  const contiguous = list.every((m, i) => breakers[first + i] === m)
  return contiguous
    ? `${head.code}–${tail.code}`
    : list.map((m) => m.code).join(", ")
}

export function locationOf(m: PanelModule) {
  return `Row ${m.row}, slot ${m.slot}`
}

export function itemCode(item: SiteItem) {
  return item.type === "port" ? `P${item.n}` : item.module.code
}
