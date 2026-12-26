import type { Floor, Panel, Room, Site, Switch } from "./schema"

export type PlacedSwitch = {
  sw: Switch
  slot: number
  span: number
}

export type PanelRow = {
  row: number
  switches: PlacedSwitch[]
  usedSlots: number
  overflow: boolean
}

export function layoutPanel(panel: Panel): PanelRow[] {
  const rows: PanelRow[] = []
  for (let row = 1; row <= panel.rowCount; row++) {
    let slot = 1
    const placed: PlacedSwitch[] = []
    for (const m of panel.switches) {
      if (m.row !== row) continue
      placed.push({ sw: m, slot, span: m.slots })
      slot += m.slots
    }
    rows.push({
      row,
      switches: placed,
      usedSlots: slot - 1,
      overflow: slot - 1 > panel.slotsPerRow,
    })
  }
  return rows
}

export type RoomRef = {
  room: Room
  floor: Floor
}

export function roomIndex(site: Site): Map<string, RoomRef> {
  const map = new Map<string, RoomRef>()
  for (const floor of site.floors) {
    for (const room of floor.rooms) map.set(room.id, { room, floor })
  }
  return map
}

export function allRooms(site: Site): RoomRef[] {
  return site.floors.flatMap((floor) =>
    floor.rooms.map((room) => ({ room, floor }))
  )
}

export function findRoomByName(site: Site, name: string): RoomRef | null {
  const key = name.trim().toLowerCase()
  if (!key) return null
  for (const ref of allRooms(site)) {
    if (ref.room.name.toLowerCase() === key) return ref
  }
  return null
}

export function switchName(sw: Pick<Switch, "code" | "label">): string {
  return sw.label === "" ? sw.code : `${sw.code} · ${sw.label}`
}

export function canSitBehindRcd(sw: Pick<Switch, "type">): boolean {
  return sw.type === "breaker" || sw.type === "other"
}

export function findSwitchByCode(panel: Panel, code: string): Switch | null {
  const key = code.trim().toUpperCase()
  return panel.switches.find((m) => m.code.toUpperCase() === key) ?? null
}

export type SiteStats = {
  floors: number
  rooms: number
  panels: number
  breakers: number
  rcds: number
  things: number
  breakersWithThings: number
  breakersWithRcd: number
}

export function siteStats(site: Site): SiteStats {
  const switches = site.panels.flatMap((p) => p.switches)
  const breakers = switches.filter((m) => m.type === "breaker")
  return {
    floors: site.floors.length,
    rooms: site.floors.reduce((n, f) => n + f.rooms.length, 0),
    panels: site.panels.length,
    breakers: breakers.length,
    rcds: switches.filter((m) => m.type === "rcd").length,
    things: switches.reduce((n, m) => n + m.things.length, 0),
    breakersWithThings: breakers.filter((m) => m.things.length > 0).length,
    breakersWithRcd: breakers.filter((m) => m.rcdId !== null).length,
  }
}
