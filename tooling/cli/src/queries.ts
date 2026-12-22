import {
  indexCabinetOf,
  indexPanelOf,
  locationOf,
  protectsRange,
} from "@workspace/core"
import type {
  IndexEntry,
  SearchResult,
  SiteIndex,
  SiteItem,
} from "@workspace/core"

function thingOf(entry: { room: string; name: string; kind: string }) {
  return { room: entry.room, name: entry.name, kind: entry.kind }
}

function switchItem(
  index: SiteIndex,
  item: Extract<SiteItem, { type: "sw" }>,
  hits: IndexEntry[]
) {
  const m = item.sw
  const panel = indexPanelOf(index, m)
  return {
    type: m.type,
    key: item.key,
    code: m.code,
    label: m.label,
    rating: m.rating,
    panel: panel?.panel.name ?? "",
    location: locationOf(m),
    rcd: m.upstream?.code ?? null,
    rcdProtects: m.upstream && panel ? protectsRange(m.upstream, panel) : null,
    protects: m.type === "rcd" ? m.protects.map((x) => x.code) : [],
    matched: hits.filter((h) => h.sw !== null).map((h) => thingOf(h)),
    feeds: m.things.map((p) => thingOf(p)),
  }
}

const sparePort = { room: "", jack: "", device: "", poe: false }

function portItem(index: SiteIndex, item: Extract<SiteItem, { type: "port" }>) {
  const { room, jack, device, poe } = item.port ?? sparePort
  return {
    type: "port" as const,
    key: item.key,
    n: item.n,
    cabinet: indexCabinetOf(index, item.cabinetId)?.cabinet.name ?? "",
    spare: item.port === null,
    room,
    jack,
    device,
    poe,
  }
}

export function itemData(
  index: SiteIndex,
  item: SiteItem,
  hits: IndexEntry[] = []
) {
  if (item.type === "sw") return switchItem(index, item, hits)
  return portItem(index, item)
}

export function resultsData(
  index: SiteIndex,
  results: readonly SearchResult[]
) {
  return results.map((r) => ({
    direct: r.direct,
    ...itemData(index, r.item, r.hits),
  }))
}

type ItemData = ReturnType<typeof itemData>

export function itemLine(item: ItemData) {
  if (item.type === "port") {
    if (item.spare) return `${item.key} (${item.cabinet}): spare`
    const extra = [item.jack, item.device, item.poe ? "PoE" : ""].filter(
      (x) => x !== ""
    )
    return `${item.key} (${item.cabinet}): ${[item.room || "no room", ...extra].join(", ")}`
  }
  const feeds = item.feeds
    .map((p) => `${p.room || "no room"} ${p.name}`)
    .join("; ")
  const rcd = item.rcd === null ? "" : `, behind ${item.rcd}`
  return `${item.code} ${item.label || item.type} [${item.location}${rcd}]${feeds === "" ? "" : `: ${feeds}`}`
}
