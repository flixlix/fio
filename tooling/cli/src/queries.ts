import { indexPanelOf, locationOf } from "@workspace/core"
import type { SearchResult, SiteIndex } from "@workspace/core"

function thingOf(entry: { room: string; name: string; kind: string }) {
  return { room: entry.room, name: entry.name, kind: entry.kind }
}

function switchData(index: SiteIndex, { sw: m, hits }: SearchResult) {
  const panel = indexPanelOf(index, m)
  return {
    type: m.type,
    key: m.key,
    code: m.code,
    label: m.label,
    rating: m.rating,
    panel: panel?.panel.name ?? "",
    location: locationOf(m),
    fedBy: m.feeder?.code ?? null,
    feedsSwitches: m.feeds.map((x) => x.code),
    matched: hits.map((h) => thingOf(h)),
    feeds: m.things.map((p) => thingOf(p)),
  }
}

export function resultsData(
  index: SiteIndex,
  results: readonly SearchResult[]
) {
  return results.map((result) => ({
    direct: result.direct,
    ...switchData(index, result),
  }))
}

export function resultLine(result: ReturnType<typeof switchData>) {
  const feeds = result.feeds
    .map((p) => `${p.room || "no room"} ${p.name}`)
    .join("; ")
  const fedBy = result.fedBy === null ? "" : `, fed by ${result.fedBy}`
  return `${result.code} ${result.label || result.type} [${result.location}${fedBy}]${feeds === "" ? "" : `: ${feeds}`}`
}
