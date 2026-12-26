import { mapsThings } from "./feeds"
import { feedsInWords } from "./position"
import { shortThingName } from "./short-name"
import type { PanelIndex, PanelSwitch, SiteIndex } from "./site-types"

function line(sw: PanelSwitch) {
  const things = sw.things.map((thing) =>
    thing.roomId === null
      ? thing.name
      : `${shortThingName(thing.name, thing.room)} (${thing.room})`
  )
  const words = things.length > 0 ? things.join(", ") : feedsInWords(sw)
  return `${sw.code}: ${words === "" ? "not written down yet" : words}`
}

function group(title: string, switches: readonly PanelSwitch[]) {
  return switches.length > 0
    ? [[title, ...switches.map((sw) => line(sw))].join("\n")]
    : []
}

function panelText({ panel, switches }: PanelIndex) {
  const listed = switches.filter((sw) => mapsThings(sw))
  const feeders = new Set(
    listed.flatMap((sw) => (sw.feeder === null ? [] : [sw.feeder]))
  )
  return [
    panel.name,
    ...[...feeders].flatMap((feeder) =>
      group(
        `Goes off with ${feeder.code}`,
        listed.filter((sw) => sw.feeder === feeder)
      )
    ),
    ...group(
      feeders.size > 0 ? "Other switches" : "Switches",
      listed.filter((sw) => sw.feeder === null)
    ),
  ].join("\n\n")
}

export function fedText(feeder: PanelSwitch): string {
  return group(`Goes off with ${feeder.code}`, feeder.feeds).join("")
}

export function siteText(index: SiteIndex): string {
  return [index.name, ...index.panels.map(panelText)].join("\n\n")
}
