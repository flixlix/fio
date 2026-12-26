import { codesInWords, feedLinks } from "./feeds"
import type { Op } from "./op-types"
import type { Site, Switch } from "./schema"

type Links = ReturnType<typeof feedLinks>

function chainAbove(links: Links, switchId: string): string[] {
  const chain: string[] = []
  let at = links.get(switchId) ?? ""
  while (at !== "" && !chain.includes(at)) {
    chain.push(at)
    at = links.get(at) ?? ""
  }
  return chain
}

function assignOps(
  site: Site,
  feederId: string | null,
  switchIds: readonly string[]
): Op[] {
  return site.panels.flatMap((panel) => {
    const ids = panel.switches
      .map((sw) => sw.id)
      .filter((id) => switchIds.includes(id))
    if (ids.length === 0) return []
    return [
      {
        type: "rcd.assign" as const,
        panelId: panel.id,
        rcdId: feederId,
        switchIds: ids,
      },
    ]
  })
}

export function feedOps(
  site: Site,
  feederId: string | null,
  switchIds: readonly string[]
): Op[] {
  const links = feedLinks(site)
  const moved = switchIds.filter(
    (id) => id !== feederId && (links.get(id) ?? null) !== feederId
  )
  if (feederId === null) return assignOps(site, null, moved)
  const top = chainAbove(links, feederId).findLast((id) => moved.includes(id))
  const makeWay =
    typeof top === "string"
      ? assignOps(site, links.get(top) ?? null, [feederId])
      : []
  return [...makeWay, ...assignOps(site, feederId, moved)]
}

function named(sw: Switch): string {
  return [sw.code, sw.label].filter((part) => part !== "").join(" ")
}

export function fedInWords(
  feeder: Switch | null,
  switches: readonly Switch[]
): string {
  const [only] = switches
  const what =
    only && switches.length === 1 ? named(only) : codesInWords(switches)
  const verb = switches.length === 1 ? "is" : "are"
  return `${what} ${verb} now fed by ${feeder ? named(feeder) : "nothing"}`
}
