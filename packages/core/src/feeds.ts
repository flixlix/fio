import { compareCodes, splitCode } from "./codes"
import { joinWords } from "./join-words"
import type { Panel, Site, Switch } from "./schema"
import type { PanelIndex, PanelSwitch, SiteIndex } from "./site-types"

type FeedLinks = ReadonlyMap<string, string>

export function feedLinks(site: Pick<Site, "panels">): FeedLinks {
  return new Map(
    site.panels
      .flatMap((panel) => panel.switches)
      .flatMap((sw) => (sw.rcdId === null ? [] : [[sw.id, sw.rcdId]]))
  )
}

export function getsPowerFrom(
  links: FeedLinks,
  switchId: string,
  sourceId: string
): boolean {
  const seen = new Set<string>()
  let at = links.get(switchId) ?? ""
  while (at !== "" && !seen.has(at)) {
    if (at === sourceId) return true
    seen.add(at)
    at = links.get(at) ?? ""
  }
  return false
}

export function feedersOf(sw: PanelSwitch): PanelSwitch[] {
  return sw.feeder ? [sw.feeder, ...feedersOf(sw.feeder)] : []
}

function mainAbove(index: SiteIndex, sw: PanelSwitch): PanelSwitch | null {
  const panel = index.panels.find((p) => p.panel.id === sw.panelId)
  const main = panel?.switches.find((m) => m.type === "main")
  if (!main || main.id === sw.id) return null
  return feedersOf(main).includes(sw) ? null : main
}

export function powerPath(index: SiteIndex, sw: PanelSwitch): PanelSwitch[] {
  const path: PanelSwitch[] = []
  let next = sw.feeder ?? mainAbove(index, sw)
  while (next && next !== sw && !path.includes(next)) {
    path.push(next)
    next = next.feeder ?? mainAbove(index, next)
  }
  return path
}

export function sharedFeeder(
  switches: readonly PanelSwitch[]
): PanelSwitch | null {
  const [first, ...rest] = switches
  if (!first || rest.length === 0) return null
  return (
    feedersOf(first).find((feeder) =>
      rest.every((sw) => feedersOf(sw).includes(feeder))
    ) ?? null
  )
}

export function mapsThings(
  sw: Pick<PanelSwitch, "type" | "feeds" | "things">
): boolean {
  if (sw.things.length > 0) return true
  return sw.type === "breaker" && sw.feeds.length === 0
}

export function thingSwitches(
  site: Pick<Site, "panels">,
  panels: readonly Panel[] = site.panels
): Switch[] {
  const feeders = new Set(feedLinks(site).values())
  return panels
    .flatMap((panel) => panel.switches)
    .filter(
      (sw) =>
        sw.things.length > 0 || (sw.type === "breaker" && !feeders.has(sw.id))
    )
}

export function allFedBy(sw: PanelSwitch): PanelSwitch[] {
  return sw.feeds.flatMap((fed) => [fed, ...allFedBy(fed)])
}

export function feedMarks(sw: PanelSwitch): ReadonlyMap<string, string> {
  const up = feedersOf(sw)
  return new Map([
    ...up.map((feeder, i): [string, string] => [
      feeder.id,
      `Feeds ${(up[i - 1] ?? sw).code}`,
    ]),
    ...allFedBy(sw).map((fed): [string, string] => [
      fed.id,
      `Fed by ${(fed.feeder ?? sw).code}`,
    ]),
  ])
}

export function cutsPower(sw: PanelSwitch): boolean {
  return sw.type === "main" || sw.type === "rcd" || sw.feeds.length > 0
}

function follows(before: string, code: string): boolean {
  const a = splitCode(before)
  const b = splitCode(code)
  return a.prefix === b.prefix && a.n !== null && b.n === a.n + 1
}

export function codesInWords(
  switches: readonly Pick<Switch, "code">[]
): string {
  const runs: string[][] = []
  for (const code of switches
    .map((sw) => sw.code)
    .toSorted((a, b) => compareCodes(a, b))) {
    const run = runs.at(-1)
    if (run && follows(run.at(-1) ?? "", code)) run.push(code)
    else runs.push([code])
  }
  return joinWords(
    runs.flatMap((run) =>
      run.length > 2 ? [`${run[0] ?? ""} to ${run.at(-1) ?? ""}`] : run
    )
  )
}

export function linkFeeds(site: Site, panels: readonly PanelIndex[]): void {
  const links = feedLinks(site)
  const switches = panels.flatMap((panel) => panel.switches)
  const byId = new Map(switches.map((sw) => [sw.id, sw]))
  for (const sw of switches) {
    const feeder = byId.get(sw.rcdId ?? "")
    if (!feeder || getsPowerFrom(links, sw.id, sw.id)) continue
    sw.feeder = feeder
    feeder.feeds.push(sw)
  }
}
