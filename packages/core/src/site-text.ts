import type { PanelIndex, PanelSwitch, SiteIndex } from "./site-types"

function line(sw: PanelSwitch) {
  const things = sw.things.map((thing) =>
    thing.roomId === null ? thing.name : `${thing.name} (${thing.room})`
  )
  const words = things.length > 0 ? things.join(", ") : sw.label
  return `${sw.code}: ${words === "" ? "not written down yet" : words}`
}

function group(title: string, switches: readonly PanelSwitch[]) {
  return switches.length > 0
    ? [[title, ...switches.map((sw) => line(sw))].join("\n")]
    : []
}

function panelText({ panel, switches }: PanelIndex) {
  const breakers = switches.filter((sw) => sw.type === "breaker")
  const rcds = switches.filter((sw) => sw.type === "rcd")
  const known = new Set(rcds.map((rcd) => rcd.id))
  return [
    panel.name,
    ...rcds.flatMap((rcd) =>
      group(
        `Behind ${rcd.code}`,
        breakers.filter((sw) => sw.rcdId === rcd.id)
      )
    ),
    ...group(
      rcds.length > 0 ? "Not behind an RCD" : "Breakers",
      breakers.filter((sw) => sw.rcdId === null || !known.has(sw.rcdId))
    ),
  ].join("\n\n")
}

export function rcdText(rcd: PanelSwitch): string {
  return group(`Behind ${rcd.code}`, rcd.protects).join("")
}

export function siteText(index: SiteIndex): string {
  return [index.name, ...index.panels.map(panelText)].join("\n\n")
}
