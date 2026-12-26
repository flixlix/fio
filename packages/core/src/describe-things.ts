import { roomIndex } from "./derive"
import { compareById, counted, eachOrCount, quoted } from "./describe-words"
import { thingKindLabels } from "./schema"
import type { Panel, Site, Switch, Thing } from "./schema"

type Located = { id: string; thing: Thing; sw: Switch }

type SwitchIds = ReadonlySet<string>

function located(site: Site): Located[] {
  return site.panels.flatMap((panel: Panel) =>
    panel.switches.flatMap((sw) =>
      sw.things.map((thing) => ({ id: thing.id, thing, sw }))
    )
  )
}

function listThings(
  items: readonly Located[],
  verb: "Added" | "Removed",
  joint: "to" | "from"
): string[] {
  const bySwitch = Map.groupBy(items, (item) => item.sw.id)
  return [...bySwitch.values()].flatMap((group) => {
    const code = group[0]?.sw.code ?? ""
    return eachOrCount(
      group,
      ({ thing }) => `${verb} ${quoted(thing.name)} ${joint} ${code}`,
      (n) => `${verb} ${counted(n, "thing")} ${joint} ${code}`
    )
  })
}

function describeKept(
  from: Located,
  to: Located,
  rooms: ReturnType<typeof roomIndex>
): string[] {
  const lines: string[] = []
  const name = quoted(to.thing.name)
  if (from.thing.name !== to.thing.name) {
    lines.push(`Renamed ${quoted(from.thing.name)} to ${name}`)
  }
  if (from.sw.id !== to.sw.id) {
    lines.push(`Moved ${name} from ${from.sw.code} to ${to.sw.code}`)
  }
  if (from.thing.kind !== to.thing.kind) {
    const kind = thingKindLabels[to.thing.kind].toLowerCase()
    lines.push(`Changed ${name} to ${kind}`)
  }
  if (from.thing.roomId !== to.thing.roomId && to.thing.roomId !== null) {
    const room = rooms.get(to.thing.roomId)?.room.name ?? ""
    lines.push(`Put ${name} in ${quoted(room)}`)
  }
  if (from.thing.roomId !== null && to.thing.roomId === null) {
    lines.push(`Took ${name} out of its room`)
  }
  return lines
}

export function describeThings(
  before: Site,
  after: Site,
  switches: { old: SwitchIds; current: SwitchIds }
): string[] {
  const { added, removed, kept } = compareById(located(before), located(after))
  const rooms = roomIndex(after)
  return [
    ...listThings(
      added.filter(({ sw }) => switches.old.has(sw.id)),
      "Added",
      "to"
    ),
    ...listThings(
      removed.filter(({ sw }) => switches.current.has(sw.id)),
      "Removed",
      "from"
    ),
    ...kept.flatMap(({ from, to }) => describeKept(from, to, rooms)),
  ]
}
