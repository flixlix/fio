import { switchName } from "./derive"
import { compareById, counted, eachOrCount, quoted } from "./describe-words"
import type { Pair } from "./describe-words"
import { switchTypeLabels } from "./schema"
import type { Panel, Site, Switch } from "./schema"

function withThings(sw: Switch): string {
  const { length } = sw.things
  return length === 0 ? "" : ` with ${counted(length, "thing")}`
}

function labelLine({ from, to }: Pair<Switch>): string[] {
  if (from.label === to.label) return []
  if (from.label === "") return [`Labelled ${to.code} ${quoted(to.label)}`]
  if (to.label === "") return [`Removed the label from ${to.code}`]
  return [
    `Changed the label of ${to.code} from ${quoted(from.label)} to ${quoted(to.label)}`,
  ]
}

function ratingLine({ from, to }: Pair<Switch>): string[] {
  if (from.rating === to.rating) return []
  if (to.rating === "") return [`Removed the rating from ${to.code}`]
  if (from.rating === "") return [`Set ${to.code} to ${to.rating}`]
  return [`Changed ${to.code} from ${from.rating} to ${to.rating}`]
}

function codeIn(site: Site, id: string | null): string {
  const switches = site.panels.flatMap((panel) => panel.switches)
  return switches.find((sw) => sw.id === id)?.code ?? "another switch"
}

function feederLine({ from, to }: Pair<Switch>, sites: Pair<Site>): string[] {
  if (from.rcdId === to.rcdId) return []
  return to.rcdId === null
    ? [`${to.code} is no longer fed by ${codeIn(sites.from, from.rcdId)}`]
    : [`${to.code} is now fed by ${codeIn(sites.to, to.rcdId)}`]
}

function describeKept(sw: Pair<Switch>, sites: Pair<Site>): string[] {
  const { from, to } = sw
  const lines = [...labelLine(sw), ...ratingLine(sw), ...feederLine(sw, sites)]
  if (from.code !== to.code) {
    lines.unshift(`Renamed ${from.code} to ${to.code}`)
  }
  if (from.type !== to.type) {
    lines.push(`Changed the type of ${to.code} to ${switchTypeLabels[to.type]}`)
  }
  if (from.slots !== to.slots) {
    lines.push(`Made ${to.code} ${counted(to.slots, "slot")} wide`)
  }
  if (from.row !== to.row) {
    lines.push(`Moved ${to.code} to row ${String(to.row)}`)
  }
  return lines
}

function reordered(kept: readonly Pair<Switch>[], panel: Panel): string[] {
  const order = new Map(panel.switches.map((sw, i) => [sw.id, i]))
  const rows = new Map<number, number>()
  const mixed = new Set<number>()
  for (const { from, to } of kept) {
    if (from.row !== to.row) continue
    const at = order.get(from.id) ?? 0
    if (at < (rows.get(to.row) ?? 0)) mixed.add(to.row)
    rows.set(to.row, at)
  }
  return [...mixed].map((row) => `Reordered the switches in row ${String(row)}`)
}

export function describeSwitches(
  panel: Pair<Panel>,
  sites: Pair<Site>
): string[] {
  const { added, removed, kept } = compareById(
    panel.from.switches,
    panel.to.switches
  )
  return [
    ...eachOrCount(
      added,
      (sw) => `Added ${switchName(sw)}${withThings(sw)}`,
      (n) => `Added ${counted(n, "switch", "switches")}`
    ),
    ...eachOrCount(
      removed,
      (sw) => `Removed ${switchName(sw)}${withThings(sw)}`,
      (n) => `Removed ${counted(n, "switch", "switches")}`
    ),
    ...kept.flatMap((sw) => describeKept(sw, sites)),
    ...reordered(kept, panel.from),
  ]
}
