import { feedLinks, getsPowerFrom } from "./feeds"
import { unlinkRoom } from "./op-helpers"
import { limits } from "./schema"
import type { Panel, Site, Switch } from "./schema"

export type Random = () => number

const modulus = 2_147_483_647
const multiplier = 16_807

export function seeded(seed: number): Random {
  let state = (seed % (modulus - 1)) + 1
  return () => {
    state = (state * multiplier) % modulus
    return (state - 1) / (modulus - 1)
  }
}

function pick<T>(random: Random, list: readonly T[]): T | null {
  return list[Math.floor(random() * list.length)] ?? null
}

function shuffle<T>(random: Random, list: readonly T[]): T[] {
  return list
    .map((item) => ({ item, key: random() }))
    .toSorted((a, b) => a.key - b.key)
    .map(({ item }) => item)
}

function chance(random: Random, p: number): boolean {
  return random() < p
}

const half = 0.5
const third = 0.3

function mutateRooms(site: Site, random: Random, tag: string) {
  site.floors = shuffle(random, site.floors)
  const rooms = site.floors.flatMap((f) => f.rooms)
  const doomed = pick(random, rooms)
  if (doomed && chance(random, half)) {
    for (const f of site.floors) {
      f.rooms = f.rooms.filter((r) => r.id !== doomed.id)
    }
    unlinkRoom(site, doomed.id)
  }
  const target = pick(random, site.floors)
  const moved = pick(
    random,
    site.floors.flatMap((f) => f.rooms)
  )
  if (target && moved && chance(random, half)) {
    for (const f of site.floors) {
      f.rooms = f.rooms.filter((r) => r.id !== moved.id)
    }
    target.rooms.splice(
      Math.floor(random() * (target.rooms.length + 1)),
      0,
      moved
    )
  }
  if (target) target.rooms.push({ id: `room-${tag}`, name: `Room ${tag}` })
}

function sortByRow(panel: Panel) {
  panel.switches = panel.switches.toSorted((a, b) => a.row - b.row)
  panel.rowCount = Math.max(panel.rowCount, ...panel.switches.map((m) => m.row))
}

function relinkFeeds(site: Site, random: Random) {
  const switches = site.panels.flatMap((panel) => panel.switches)
  const ids = switches.map((m) => m.id)
  for (const m of switches) {
    if (m.rcdId !== null && !ids.includes(m.rcdId)) m.rcdId = null
    if (chance(random, third)) m.rcdId = pick(random, ids)
    if (getsPowerFrom(feedLinks(site), m.id, m.id)) m.rcdId = null
  }
}

function newSwitch(tag: string, row: number): Switch {
  return {
    id: `switch-${tag}`,
    code: `N${tag}`.slice(0, limits.code),
    type: "breaker",
    rating: "B16",
    label: "",
    row,
    slots: 1,
    rcdId: null,
    things: [{ id: `thing-${tag}`, roomId: null, name: "Lamp", kind: "light" }],
  }
}

function moveThings(panel: Panel, random: Random) {
  const from = pick(random, panel.switches)
  const to = pick(random, panel.switches)
  const thing = from?.things[0]
  if (!from || !to || !thing) return
  from.things = from.things.filter((p) => p.id !== thing.id)
  to.things.splice(Math.floor(random() * (to.things.length + 1)), 0, thing)
}

function mutateSwitches(panel: Panel, random: Random, tag: string) {
  panel.switches = shuffle(random, panel.switches)
  for (const m of panel.switches) {
    if (chance(random, third)) m.row = 1 + Math.floor(random() * panel.rowCount)
    if (chance(random, third)) m.label = `L${tag}`
    if (chance(random, third) && m.type !== "main") {
      m.type = pick(random, ["breaker", "rcd", "other"] as const) ?? "breaker"
    }
  }
  const doomed = pick(random, panel.switches)
  if (doomed && chance(random, half)) {
    panel.switches = panel.switches.filter((m) => m !== doomed)
  }
  if (chance(random, half)) {
    panel.switches.push(
      newSwitch(`${tag}-${panel.id}`, Math.min(panel.rowCount + 1, limits.rows))
    )
  }
  moveThings(panel, random)
  sortByRow(panel)
}

function mutateCabinets(site: Site, random: Random, tag: string) {
  site.cabinets = shuffle(random, site.cabinets)
  for (const cabinet of site.cabinets) {
    cabinet.ports = cabinet.ports.filter(() => chance(random, half + third))
    const n = 1 + Math.floor(random() * cabinet.portCount)
    const ports = cabinet.ports.filter((p) => p.n !== n)
    ports.push({
      n,
      roomId: null,
      jack: `J${tag}`,
      device: "AP",
      poe: chance(random, half),
    })
    cabinet.ports = ports.toSorted((a, b) => a.n - b.n)
  }
}

export function mutateSite(site: Site, random: Random, tag: string): Site {
  const next = structuredClone(site)
  if (chance(random, third)) next.name = `Site ${tag}`
  mutateRooms(next, random, tag)
  next.panels = shuffle(random, next.panels)
  for (const panel of next.panels) mutateSwitches(panel, random, tag)
  relinkFeeds(next, random)
  mutateCabinets(next, random, tag)
  return next
}
