import { capitalize, cleanItem, findRoomIn } from "./ai-text"
import type { ClauseContext } from "./ai-types"
import { expandNumbers } from "./codes"
import type { PortPatch } from "./op-types"
import { portInUse } from "./derive"
import type { Cabinet, Site } from "./schema"

const portPattern =
  /\bports?\s*#?\s*(?<numbers>\d+(?:\s*(?:-|–|to|\.\.)\s*\d+)?(?:\s*(?:,|and)\s*\d+)*)/iu
const jackPattern =
  /\bjack\s+(?<jack>[\w-]+(?:\s+(?:left|right|top|bottom))?)/iu
const jackWords = /^(?:ceiling|desk|wall|window|counter)\b/iu
const linkWords =
  /\b(?:is|are|goes|go|leads|lead|to|in|at|for|the|connected|on)\b/giu

const deviceRename: Record<string, string> = {
  ap: "Wi-Fi access point",
  "access point": "Wi-Fi access point",
  wifi: "Wi-Fi access point",
  "wi-fi": "Wi-Fi access point",
  tv: "TV",
  pc: "PC",
  nas: "NAS",
}

const portMove =
  /\bport\s*#?\s*(?<from>\d+)\s*(?:to|→|->|onto|into)\s*(?:port\s*#?\s*)?(?<to>\d+)\b/iu
const moveWord = /\b(?:mov(?:e|ed|es)|from|swap(?:ped)?|unplug(?:ged)?)\b/iu

type PortDraft = { rest: string; patch: PortPatch; roomName: string | null }

function takeRoom(site: Site, draft: PortDraft) {
  const room = findRoomIn(site, draft.rest)
  if (!room) return
  draft.patch.roomId = room.ref.room.id
  draft.roomName = room.ref.room.name
  draft.rest = draft.rest.replace(room.match, " ")
}

function takePoe(draft: PortDraft) {
  if (!/\bpoe\b/iu.test(draft.rest)) return
  draft.patch.poe = true
  draft.rest = draft.rest.replaceAll(/\b(?:with\s+)?poe\b/giu, " ")
}

function takeJack(draft: PortDraft) {
  const match = jackPattern.exec(draft.rest)
  if (!match) return
  const { jack = "" } = match.groups ?? {}
  draft.patch.jack = capitalize(jack)
  draft.rest = draft.rest.replace(match[0], " ")
}

function takeDevice(draft: PortDraft) {
  const words = draft.rest.replaceAll(linkWords, " ").replaceAll(/[,:]/gu, " ")
  const device = cleanItem(words.replaceAll(/\s+/gu, " "))
  if (device === "") return
  if (!("jack" in draft.patch) && jackWords.test(device)) {
    draft.patch.jack = capitalize(device)
    return
  }
  draft.patch.device = deviceRename[device.toLowerCase()] ?? capitalize(device)
}

function describe(draft: PortDraft): string {
  const { jack, device, poe } = draft.patch
  return [
    draft.roomName,
    typeof jack === "string" ? `jack ${jack}` : null,
    device,
    poe === true ? "PoE" : null,
  ]
    .filter((part) => typeof part === "string" && part !== "")
    .join(" · ")
}

function proposePortMove(ctx: ClauseContext, cabinet: Cabinet): boolean {
  const { from = "", to = "" } = portMove.exec(ctx.clause)?.groups ?? {}
  if (from === "" || !moveWord.test(ctx.clause)) return false
  const port = cabinet.ports.find((p) => p.n === Number(from))
  if (!port || !portInUse(port)) {
    ctx.out.notes.push(`Nothing is noted on port ${from} yet.`)
    return true
  }
  const { n, ...patch } = port
  ctx.out.ops.push(
    { type: "port.set", cabinetId: cabinet.id, n: Number(to), patch },
    { type: "port.clear", cabinetId: cabinet.id, ns: [n] }
  )
  const what = port.device === "" ? "What's on it" : port.device
  ctx.out.changes.push(`${what} moves from port ${n} to port ${to}`)
  return true
}

function proposePortPatch(
  ctx: ClauseContext,
  cabinet: Cabinet,
  match: RegExpExecArray
) {
  const { numbers = "" } = match.groups ?? {}
  const ns = expandNumbers(numbers.replaceAll(/\band\b/giu, ","))
  const draft: PortDraft = {
    rest: ctx.clause.replace(match[0], " "),
    patch: {},
    roomName: null,
  }
  takeRoom(ctx.site, draft)
  takePoe(draft)
  takeJack(draft)
  takeDevice(draft)
  if (Object.keys(draft.patch).length === 0) {
    ctx.out.notes.push(`Not sure what to change on port ${ns.join(", ")}.`)
    return
  }
  for (const n of ns) {
    ctx.out.ops.push({
      type: "port.set",
      cabinetId: cabinet.id,
      n,
      patch: draft.patch,
    })
    ctx.out.changes.push(`Port ${n} → ${describe(draft)}`)
  }
}

export function proposePorts(ctx: ClauseContext): boolean {
  const match = portPattern.exec(ctx.clause)
  if (!match) return false
  const cabinet =
    ctx.site.cabinets.find((c) => c.id === ctx.cabinetId) ??
    ctx.site.cabinets[0]
  if (!cabinet) {
    ctx.out.notes.push(
      `“${ctx.clause}” mentions a port, but there is no network cabinet yet.`
    )
    return true
  }
  if (!proposePortMove(ctx, cabinet)) proposePortPatch(ctx, cabinet, match)
  return true
}
