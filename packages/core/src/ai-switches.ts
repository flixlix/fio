import { newSwitch, newThing } from "./actions"
import {
  capitalize,
  escapeRegExp,
  findRoomIn,
  guessThingKind,
  itemsFrom,
} from "./ai-text"
import type { RoomMatch } from "./ai-text"
import type { SwitchClauseContext } from "./ai-types"
import { findSwitchByCode } from "./derive"
import type { SwitchPatch } from "./op-types"
import type { Panel, Switch, Thing } from "./schema"
import { SPARE_LABEL } from "./unmapped"

const codeToken = /\b(?<code>[A-Z]{1,4}\d{1,3})\b/giu
const ratingCode = /^[BCD]\d{1,2}$/iu
const portCode = /^(?:port|jack)\d+$/iu
const rcdPhrase =
  /\b(?:behind|on|under|via|after|protected by|rcd)\s+(?<rcd>[A-Z]{1,4}\s?\d{1,3})\b/iu
const ratingToken = /\b(?<rating>\d?×?[BCD]\d{1,2})(?:\s*A)?\b/iu
const leadPattern =
  /\b(?:is|are|feeds|powers|supplies|for|=|:)\s*(?<body>.*)$/iu
const sparePattern = /^(?:spare|unused|free|empty)\b/iu
const trailingPreposition = /\b(?:in|of)\s+(?:the\s+)?(?=[,.]|$)/giu
const MAX_LABEL = 60

type Picked = { code: string; sw: Switch | null }

type SwitchDraft = SwitchClauseContext & {
  sw: Switch
  rest: string
  patch: SwitchPatch
}

function codesIn(text: string): string[] {
  return [...text.matchAll(codeToken)].flatMap((m) => {
    const { code = "" } = m.groups ?? {}
    return code === "" ? [] : [code]
  })
}

function pickSwitch(panel: Panel, text: string): Picked | null {
  const tokens = codesIn(text)
  for (const t of tokens) {
    const m = findSwitchByCode(panel, t)
    if (m) return { code: m.code, sw: m }
  }
  const fresh = tokens.find((t) => !ratingCode.test(t) && !portCode.test(t))
  return typeof fresh === "string"
    ? { code: fresh.toUpperCase(), sw: null }
    : null
}

function ensureSwitch(ctx: SwitchClauseContext, picked: Picked): Switch {
  if (picked.sw) return picked.sw
  const row = Math.max(1, ctx.panel.rowCount)
  const sw = newSwitch(picked.code, row)
  ctx.out.ops.push({
    type: "switch.add",
    panelId: ctx.panel.id,
    switches: [sw],
  })
  ctx.out.changes.push(`Add ${sw.code} to row ${row}`)
  return sw
}

function takeRcd(d: SwitchDraft) {
  const match = rcdPhrase.exec(d.rest)
  if (!match) return
  const { rcd: code = "" } = match.groups ?? {}
  const rcd = findSwitchByCode(d.panel, code.replaceAll(/\s/gu, ""))
  if (rcd?.type !== "rcd" || d.sw.type === "rcd") return
  if (d.sw.rcdId !== rcd.id) {
    d.patch.rcdId = rcd.id
    d.out.changes.push(`${d.sw.code} sits behind ${rcd.code}`)
  }
  d.rest = d.rest.replace(match[0], " ")
}

function takeRating(d: SwitchDraft) {
  const match = ratingToken.exec(d.rest)
  if (!match) return
  d.rest = d.rest.replace(match[0], " ")
  const { rating = "" } = match.groups ?? {}
  const text = rating.toUpperCase().replace("X", "×")
  if (text === "" || text === d.sw.rating.toUpperCase()) return
  d.patch.rating = text
  d.out.changes.push(`${d.sw.code} rating → ${text}`)
}

function markSpare(d: SwitchDraft) {
  if (d.sw.label === SPARE_LABEL) return
  d.patch.label = SPARE_LABEL
  d.out.changes.push(`${d.sw.code} label → ${SPARE_LABEL}`)
}

function bodyOf(d: SwitchDraft, room: RoomMatch | null): string {
  const { body = d.rest } = leadPattern.exec(d.rest)?.groups ?? {}
  const text = body.trim()
  if (sparePattern.test(text)) {
    markSpare(d)
    return ""
  }
  if (!room) return text
  return text.replace(room.match, " ").replaceAll(trailingPreposition, " ")
}

function thingKey(roomId: string | null, name: string): string {
  return `${roomId ?? "none"}|${name.toLowerCase()}`
}

function newThingsFor(
  d: SwitchDraft,
  items: string[],
  roomId: string | null
): Thing[] {
  const known = new Set(d.sw.things.map((p) => thingKey(p.roomId, p.name)))
  return items.flatMap((item) => {
    const name = capitalize(item)
    const key = thingKey(roomId, name)
    if (known.has(key)) return []
    known.add(key)
    return [newThing(name, guessThingKind(item), roomId)]
  })
}

function addThings(d: SwitchDraft, things: Thing[], room: RoomMatch | null) {
  if (things.length === 0) return
  d.out.ops.push({
    type: "thing.add",
    panelId: d.panel.id,
    switchId: d.sw.id,
    things,
  })
  const where = room ? `${room.ref.room.name} · ` : ""
  for (const p of things) {
    d.out.changes.push(`${d.sw.code} feeds ${where}${p.name} (${p.kind})`)
  }
  if (!room) {
    d.out.notes.push(
      `No room matched in “${d.clause}”. Pick one after applying.`
    )
  }
}

function applyLabel(d: SwitchDraft, things: Thing[], room: RoomMatch | null) {
  const unlabelled = d.sw.label === "" && !("label" in d.patch)
  if (!unlabelled || things.length === 0) return
  const prefix = room ? `${room.ref.room.name} ` : ""
  const names = things.map((p) => p.name.toLowerCase()).join(", ")
  d.patch.label = capitalize(`${prefix}${names}`.slice(0, MAX_LABEL))
  d.out.changes.push(`${d.sw.code} label → ${d.patch.label}`)
}

function finish(d: SwitchDraft, thingCount: number, existed: boolean) {
  const changed = Object.keys(d.patch).length > 0
  if (changed) {
    d.out.ops.push({
      type: "switch.update",
      panelId: d.panel.id,
      switchId: d.sw.id,
      patch: d.patch,
    })
  }
  if (!changed && thingCount === 0 && existed) {
    d.out.notes.push(`Nothing new to change on ${d.sw.code}.`)
  }
}

export function proposeSwitch(ctx: SwitchClauseContext): boolean {
  const picked = pickSwitch(ctx.panel, ctx.clause)
  if (!picked) return false
  const codePattern = new RegExp(`\\b${escapeRegExp(picked.code)}\\b`, "iu")
  const d: SwitchDraft = {
    ...ctx,
    sw: ensureSwitch(ctx, picked),
    rest: ctx.clause.replace(codePattern, " "),
    patch: {},
  }
  takeRcd(d)
  takeRating(d)
  const room = findRoomIn(ctx.site, d.rest)
  const roomId = room?.ref.room.id ?? null
  const things = newThingsFor(d, itemsFrom(bodyOf(d, room)), roomId)
  addThings(d, things, room)
  applyLabel(d, things, room)
  finish(d, things.length, picked.sw !== null)
  return true
}
