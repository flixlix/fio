import { compareById, counted, quoted } from "./describe-words"
import type { Pair } from "./describe-words"
import { describePlaces } from "./describe-rooms"
import { describeSwitches } from "./describe-switches"
import { describeThings } from "./describe-things"
import { roomIndex } from "./derive"
import { sameContent } from "./diff"
import type { Panel, Site } from "./schema"

function describeHome(before: Site, after: Site): string[] {
  const lines: string[] = []
  if (before.name !== after.name) {
    lines.push(
      `Renamed the home from ${quoted(before.name)} to ${quoted(after.name)}`
    )
  }
  const from = before.electricianPhone ?? ""
  const to = after.electricianPhone ?? ""
  if (from !== to) {
    const verb = from === "" ? "Added" : "Changed"
    lines.push(`${to === "" ? "Removed" : verb} the electrician’s number`)
  }
  return lines
}

function describePanel({ from, to }: Pair<Panel>, sites: Pair<Site>): string[] {
  const lines: string[] = []
  if (from.name !== to.name) {
    lines.push(`Renamed the panel ${quoted(from.name)} to ${quoted(to.name)}`)
  }
  if (from.roomId !== to.roomId) {
    const room = roomIndex(sites.to).get(to.roomId ?? "")
    lines.push(
      room
        ? `Put ${quoted(to.name)} in ${quoted(room.room.name)}`
        : `Took ${quoted(to.name)} out of its room`
    )
  }
  if (from.rowCount !== to.rowCount || from.slotsPerRow !== to.slotsPerRow) {
    lines.push(
      `Resized ${quoted(to.name)} to ${counted(to.rowCount, "row")} of ${counted(to.slotsPerRow, "slot")}`
    )
  }
  return [...lines, ...describeSwitches({ from, to }, sites)]
}

function switchIds(panels: readonly Panel[]): Set<string> {
  return new Set(panels.flatMap((panel) => panel.switches.map((sw) => sw.id)))
}

function describePanels(before: Site, after: Site): string[] {
  const { added, removed, kept } = compareById(before.panels, after.panels)
  const old = switchIds(before.panels)
  const current = switchIds(after.panels)
  return [
    ...added.map((panel) => `Added the panel ${quoted(panel.name)}`),
    ...removed.map((panel) => `Removed the panel ${quoted(panel.name)}`),
    ...kept.flatMap((panel) =>
      describePanel(panel, { from: before, to: after })
    ),
    ...describeThings(before, after, { old, current }),
  ]
}

export function describeChanges(before: Site, after: Site): string[] {
  if (sameContent(before, after)) return []
  const lines = [
    ...describeHome(before, after),
    ...describePlaces(before, after),
    ...describePanels(before, after),
  ]
  return lines.length > 0 ? lines : ["Changed other details"]
}
