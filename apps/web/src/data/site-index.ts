import { layoutPanel } from "@workspace/core"
import type { Cabinet, Module, Panel, PointKind, Site } from "@workspace/core"

export type PointView = {
  id: string
  room: string
  name: string
  kind: PointKind
}

export type PanelModule = Omit<Module, "points"> & {
  key: string
  slot: number
  panelId: string
  points: PointView[]
  upstream: PanelModule | null
  protects: PanelModule[]
}

export type PortView = {
  key: string
  n: number
  room: string
  jack: string
  device: string
  poe: boolean
  cabinetId: string
}

export type PanelIndex = {
  panel: Panel
  rows: { row: number; modules: PanelModule[] }[]
  cols: number
  modules: PanelModule[]
}

export type CabinetIndex = {
  cabinet: Cabinet
  ports: PortView[]
  portByN: Map<number, PortView>
  portCount: number
  ordinal: number
}

export type EntryKind = PointKind | "data"

export type Entry = {
  kind: EntryKind
  room: string
  name: string
  module: PanelModule | null
  port: PortView | null
  haystack: string
  words: string[]
}

export type Item =
  | { type: "module"; key: string; module: PanelModule }
  | {
      type: "port"
      key: string
      n: number
      port: PortView | null
      cabinetId: string
    }

export type SiteIndex = {
  site: Site
  name: string
  panels: PanelIndex[]
  cabinets: CabinetIndex[]
  modules: PanelModule[]
  breakers: PanelModule[]
  rcds: PanelModule[]
  ports: PortView[]
  entries: Entry[]
  floors: { name: string; rooms: string[] }[]
  rooms: string[]
  byKey: Map<string, PanelModule>
  roomBySlug: Map<string, string>
}

const KIND_WORDS: Record<EntryKind, string> = {
  light: "light lights lamp ceiling",
  socket: "socket sockets outlet plug power",
  appliance: "appliance device machine",
  data: "network lan ethernet data port jack patch internet",
}

const STOP_WORDS = new Set(
  "a an and the of for to in on at my which what whats where when breaker breakers fuse fuses circuit switch switching off turn do does i im is it need want work working change replace how can from with goes go dark should mount install fix there this that me we".split(
    " "
  )
)

const CODE_TOKEN = /^[a-z]{1,4}\d+(?:~\d+)?$/

export function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
}

export function slugify(value: string) {
  return normalize(value)
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function lowerFirst(text: string) {
  const [first = ""] = text.split(/\s/)
  if (/[A-Z]/.test(first.slice(1))) return text
  return text.charAt(0).toLowerCase() + text.slice(1)
}

export function portKey(n: number, ordinal = 1) {
  return ordinal > 1 ? `P${n}~${ordinal}` : `P${n}`
}

export function buildIndex(site: Site): SiteIndex {
  const roomNames = new Map<string, string>()
  const floorOfRoom = new Map<string, string>()
  for (const floor of site.floors) {
    for (const room of floor.rooms) {
      roomNames.set(room.id, room.name)
      floorOfRoom.set(room.name, floor.name)
    }
  }
  const roomName = (id: string | null) => (id ? (roomNames.get(id) ?? "") : "")

  const byKey = new Map<string, PanelModule>()
  const panels: PanelIndex[] = site.panels.map((panel, p) => {
    const byId = new Map<string, PanelModule>()
    const rows = layoutPanel(panel)
      .filter((r) => r.modules.length)
      .map((r) => ({
        row: r.row,
        modules: r.modules.map(({ module: m, slot }) => {
          const code = m.code.toUpperCase()
          const key = byKey.has(code) ? `${code}~${p + 1}` : code
          const view: PanelModule = {
            ...m,
            key,
            slot,
            panelId: panel.id,
            points: m.points.map((pt) => ({
              id: pt.id,
              room: roomName(pt.roomId),
              name: pt.name,
              kind: pt.kind,
            })),
            upstream: null,
            protects: [],
          }
          byKey.set(key, view)
          byId.set(m.id, view)
          return view
        }),
      }))
    const modules = rows.flatMap((r) => r.modules)
    for (const m of modules) {
      const up = m.rcdId ? byId.get(m.rcdId) : undefined
      if (up && up.type === "rcd") {
        m.upstream = up
        up.protects.push(m)
      }
    }
    const used = Math.max(0, ...layoutPanel(panel).map((r) => r.usedUnits))
    return { panel, rows, modules, cols: Math.max(panel.unitsPerRow, used) }
  })

  const cabinets: CabinetIndex[] = site.cabinets.map((cabinet, c) => {
    const ports = [...cabinet.ports]
      .sort((a, b) => a.n - b.n)
      .map((port) => ({
        key: portKey(port.n, c + 1),
        n: port.n,
        room: roomName(port.roomId),
        jack: port.jack,
        device: port.device,
        poe: port.poe,
        cabinetId: cabinet.id,
      }))
    return {
      cabinet,
      ports,
      portByN: new Map(ports.map((p) => [p.n, p])),
      portCount: Math.max(cabinet.portCount, ports.at(-1)?.n ?? 0),
      ordinal: c + 1,
    }
  })

  const modules = panels.flatMap((p) => p.modules)
  const ports = cabinets.flatMap((c) => c.ports)
  const entries: Entry[] = []
  for (const m of modules) {
    if (m.type !== "breaker") continue
    for (const pt of m.points) {
      entries.push(
        makeEntry(pt.kind, pt.room, pt.name, m, null, [
          floorOfRoom.get(pt.room) ?? "",
          m.code,
          m.label,
          m.rating,
        ])
      )
    }
  }
  for (const p of ports) {
    if (!p.room && !p.jack && !p.device) continue
    entries.push(
      makeEntry("data", p.room, p.jack || "Jack", null, p, [
        floorOfRoom.get(p.room) ?? "",
        `P${p.n}`,
        p.device,
        p.poe ? "poe" : "",
      ])
    )
  }

  const floors = site.floors.map((f) => ({
    name: f.name,
    rooms: f.rooms.map((r) => r.name),
  }))
  const unplaced = entries.some((e) => !e.room)
  if (unplaced) floors.push({ name: "No room", rooms: [""] })
  const rooms = floors
    .flatMap((f) => f.rooms)
    .filter((r) => r && entries.some((e) => e.room === r))

  return {
    site,
    name: site.name,
    panels,
    cabinets,
    modules,
    breakers: modules.filter((m) => m.type === "breaker"),
    rcds: modules.filter((m) => m.type === "rcd"),
    ports,
    entries,
    floors,
    rooms,
    byKey,
    roomBySlug: new Map(rooms.map((r) => [slugify(r), r])),
  }
}

function makeEntry(
  kind: EntryKind,
  room: string,
  name: string,
  module: PanelModule | null,
  port: PortView | null,
  extra: string[]
): Entry {
  const haystack = normalize(
    [room, name, KIND_WORDS[kind], ...extra].filter(Boolean).join(" ")
  )
  return {
    kind,
    room,
    name,
    module,
    port,
    haystack,
    words: haystack.split(/[^a-z0-9]+/),
  }
}

export function panelOf(index: SiteIndex, module: PanelModule) {
  return index.panels.find((p) => p.panel.id === module.panelId) ?? null
}

export function cabinetOf(index: SiteIndex, cabinetId: string) {
  return index.cabinets.find((c) => c.cabinet.id === cabinetId) ?? null
}

export function resolveItem(index: SiteIndex, key: string): Item | null {
  const code = key.trim().toUpperCase()
  if (!code) return null
  const module = index.byKey.get(code)
  if (module) return { type: "module", key: module.key, module }
  const match = /^P(?:ORT)?\s*(\d+)(?:~(\d+))?$/.exec(code)
  if (!match) return null
  const n = Number(match[1])
  const cabinet = index.cabinets[Number(match[2] ?? 1) - 1]
  if (!cabinet || n < 1 || n > cabinet.portCount) return null
  return {
    type: "port",
    key: portKey(n, cabinet.ordinal),
    n,
    port: cabinet.portByN.get(n) ?? null,
    cabinetId: cabinet.cabinet.id,
  }
}

export type SearchResult = {
  item: Item
  hits: Entry[]
  direct: boolean
}

function tokenize(query: string) {
  return normalize(query)
    .replace(/[?!.,;:]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
}

function matches(entry: Entry, token: string) {
  if (CODE_TOKEN.test(token)) return entry.words.includes(token)
  if (entry.haystack.includes(token)) return true
  return (
    token.length > 3 &&
    token.endsWith("s") &&
    entry.haystack.includes(token.slice(0, -1))
  )
}

function entryItem(entry: Entry): Item | null {
  if (entry.module) {
    return { type: "module", key: entry.module.key, module: entry.module }
  }
  if (entry.port) {
    return {
      type: "port",
      key: entry.port.key,
      n: entry.port.n,
      port: entry.port,
      cabinetId: entry.port.cabinetId,
    }
  }
  return null
}

export function search(
  index: SiteIndex,
  query: string,
  { loose = false }: { loose?: boolean } = {}
): SearchResult[] {
  const tokens = tokenize(query).filter((t) => !STOP_WORDS.has(t))
  const results = new Map<string, SearchResult>()
  const directs = [
    resolveItem(index, query),
    ...tokens.map((t) => (CODE_TOKEN.test(t) ? resolveItem(index, t) : null)),
  ]
  for (const direct of directs) {
    if (direct && !results.has(direct.key)) {
      results.set(direct.key, { item: direct, hits: [], direct: true })
    }
  }
  if (!tokens.length) return [...results.values()]

  const textTokens = tokens.filter(
    (t) => !CODE_TOKEN.test(t) || !resolveItem(index, t)
  )
  const scored = index.entries.map((entry) => ({
    entry,
    score: textTokens.filter((t) => matches(entry, t)).length,
  }))
  const best = Math.max(0, ...scored.map((s) => s.score))
  const needed = textTokens.length
  const keep = (score: number) =>
    needed > 0 &&
    (score === needed ||
      (loose && results.size === 0 && score === best && best > 0))

  for (const { entry, score } of scored) {
    if (!keep(score)) continue
    const item = entryItem(entry)
    if (!item) continue
    const existing = results.get(item.key)
    if (existing) existing.hits.push(entry)
    else results.set(item.key, { item, hits: [entry], direct: false })
  }

  const order = new Map<string, number>()
  index.modules.forEach((m, i) => order.set(m.key, i))
  index.ports.forEach((p, i) => order.set(p.key, index.modules.length + i))
  return [...results.values()].sort(
    (a, b) =>
      Number(b.direct) - Number(a.direct) ||
      (order.get(a.item.key) ?? 0) - (order.get(b.item.key) ?? 0)
  )
}

export function entriesForRoom(index: SiteIndex, room: string) {
  return index.entries.filter((e) => e.room === room)
}

export function protectsRange(rcd: PanelModule, index: SiteIndex) {
  const list = rcd.protects
  const head = list[0]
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
