import { layoutPanel, roomIndex } from "./derive"
import { feedLinks, getsPowerFrom } from "./feeds"
import type { Panel, Site, Switch } from "./schema"
import { saysEmpty } from "./unmapped"

type FeedLinks = {
  links: ReturnType<typeof feedLinks>
  known: ReadonlySet<string>
  feeders: ReadonlySet<string | null>
}

export type IssueLevel = "error" | "warning"

export type Issue = {
  level: IssueLevel
  code:
    | "duplicate-code"
    | "bad-feed"
    | "missing-room"
    | "row-overflow"
    | "empty-breaker"
    | "unlabelled-breaker"
    | "duplicate-id"
  message: string
  panelId?: string
  switchId?: string
}

type Labelled = { id: string; label: string }

function siteIds(site: Site): Labelled[] {
  return [
    ...site.floors.flatMap((f) => [
      { id: f.id, label: `Floor ${f.name}` },
      ...f.rooms.map((r) => ({ id: r.id, label: `Room ${r.name}` })),
    ]),
    ...site.panels.flatMap((panel) => [
      { id: panel.id, label: `Panel ${panel.name}` },
      ...panel.switches.flatMap((m) => [
        { id: m.id, label: m.code },
        ...m.things.map((p) => ({ id: p.id, label: `${m.code} ${p.name}` })),
      ]),
    ]),
  ]
}

function duplicateIdIssues(site: Site): Issue[] {
  const seen = new Set<string>()
  const issues: Issue[] = []
  for (const { id, label } of siteIds(site)) {
    if (seen.has(id)) {
      issues.push({
        level: "error",
        code: "duplicate-id",
        message: `${label} has a duplicate id ${id}`,
      })
    }
    seen.add(id)
  }
  return issues
}

function feedIssue(panel: Panel, m: Switch, links: FeedLinks): Issue[] {
  if (m.rcdId === null) return []
  const missing = !links.known.has(m.rcdId)
  if (!missing && !getsPowerFrom(links.links, m.id, m.id)) return []
  return [
    {
      level: "error",
      code: "bad-feed",
      message: missing
        ? `${m.code} is fed by a switch that no longer exists`
        : `${m.code} ends up feeding itself`,
      panelId: panel.id,
      switchId: m.id,
    },
  ]
}

function thingRoomIssues(panel: Panel, m: Switch, rooms: Set<string>): Issue[] {
  return m.things
    .filter((p) => p.roomId !== null && !rooms.has(p.roomId))
    .map((p) => ({
      level: "error",
      code: "missing-room",
      message: `${m.code} · ${p.name} is in a room that no longer exists`,
      panelId: panel.id,
      switchId: m.id,
    }))
}

function emptyBreakerIssue(
  panel: Panel,
  m: Switch,
  { feeders }: FeedLinks
): Issue[] {
  if (m.type === "main" || m.things.length > 0) return []
  if (feeders.has(m.id)) return []
  if (saysEmpty(m.label)) return []
  const labelled = m.label !== ""
  if (labelled && m.type !== "breaker") return []
  return [
    {
      level: "warning",
      code: labelled ? "empty-breaker" : "unlabelled-breaker",
      message: labelled
        ? `${m.code} has no lights, sockets or appliances yet`
        : `${m.code} has no label and nothing attached`,
      panelId: panel.id,
      switchId: m.id,
    },
  ]
}

function duplicateCodeIssues(panel: Panel): Issue[] {
  const counts = new Map<string, number>()
  for (const m of panel.switches) {
    const code = m.code.toUpperCase()
    counts.set(code, (counts.get(code) ?? 0) + 1)
  }
  return [...counts]
    .filter(([, count]) => count > 1)
    .map(([code, count]) => ({
      level: "error",
      code: "duplicate-code",
      message: `${code} appears ${count} times in ${panel.name}`,
      panelId: panel.id,
    }))
}

function overflowIssues(panel: Panel): Issue[] {
  return layoutPanel(panel)
    .filter((row) => row.overflow)
    .map((row) => ({
      level: "warning",
      code: "row-overflow",
      message: `Row ${row.row} of ${panel.name} uses ${row.usedSlots} of ${panel.slotsPerRow} slots`,
      panelId: panel.id,
    }))
}

function panelIssues(
  panel: Panel,
  rooms: Set<string>,
  links: FeedLinks
): Issue[] {
  return [
    ...panel.switches.flatMap((m) => [
      ...feedIssue(panel, m, links),
      ...thingRoomIssues(panel, m, rooms),
      ...emptyBreakerIssue(panel, m, links),
    ]),
    ...duplicateCodeIssues(panel),
    ...overflowIssues(panel),
  ]
}

export function siteIssues(site: Site): Issue[] {
  const rooms = new Set(roomIndex(site).keys())
  const switches = site.panels.flatMap((p) => p.switches)
  const links: FeedLinks = {
    links: feedLinks(site),
    known: new Set(switches.map((m) => m.id)),
    feeders: new Set(switches.map((m) => m.rcdId)),
  }
  return [
    ...duplicateIdIssues(site),
    ...site.panels.flatMap((panel) => panelIssues(panel, rooms, links)),
  ]
}
