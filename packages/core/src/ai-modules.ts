import { newModule, newPoint } from "./actions"
import {
  capitalize,
  escapeRegExp,
  findRoomIn,
  guessPointKind,
  itemsFrom,
} from "./ai-text"
import type { RoomMatch } from "./ai-text"
import type { ModuleClauseContext } from "./ai-types"
import { findModuleByCode } from "./derive"
import type { ModulePatch } from "./op-types"
import type { Module, Panel, Point } from "./schema"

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
const SPARE = "Spare"
const MAX_LABEL = 60

type Picked = { code: string; module: Module | null }

type ModuleDraft = ModuleClauseContext & {
  module: Module
  rest: string
  patch: ModulePatch
}

function codesIn(text: string): string[] {
  return [...text.matchAll(codeToken)].flatMap((m) => {
    const { code = "" } = m.groups ?? {}
    return code === "" ? [] : [code]
  })
}

function pickModule(panel: Panel, text: string): Picked | null {
  const tokens = codesIn(text)
  for (const t of tokens) {
    const m = findModuleByCode(panel, t)
    if (m) return { code: m.code, module: m }
  }
  const fresh = tokens.find((t) => !ratingCode.test(t) && !portCode.test(t))
  return typeof fresh === "string"
    ? { code: fresh.toUpperCase(), module: null }
    : null
}

function ensureModule(ctx: ModuleClauseContext, picked: Picked): Module {
  if (picked.module) return picked.module
  const row = Math.max(1, ctx.panel.rowCount)
  const module = newModule(picked.code, row)
  ctx.out.ops.push({
    type: "module.add",
    panelId: ctx.panel.id,
    modules: [module],
  })
  ctx.out.changes.push(`Add ${module.code} to row ${row}`)
  return module
}

function takeRcd(d: ModuleDraft) {
  const match = rcdPhrase.exec(d.rest)
  if (!match) return
  const { rcd: code = "" } = match.groups ?? {}
  const rcd = findModuleByCode(d.panel, code.replaceAll(/\s/gu, ""))
  if (rcd?.type !== "rcd" || d.module.type === "rcd") return
  if (d.module.rcdId !== rcd.id) {
    d.patch.rcdId = rcd.id
    d.out.changes.push(`${d.module.code} sits behind ${rcd.code}`)
  }
  d.rest = d.rest.replace(match[0], " ")
}

function takeRating(d: ModuleDraft) {
  const match = ratingToken.exec(d.rest)
  if (!match) return
  d.rest = d.rest.replace(match[0], " ")
  const { rating = "" } = match.groups ?? {}
  const text = rating.toUpperCase().replace("X", "×")
  if (text === "" || text === d.module.rating.toUpperCase()) return
  d.patch.rating = text
  d.out.changes.push(`${d.module.code} rating → ${text}`)
}

function markSpare(d: ModuleDraft) {
  if (d.module.label === SPARE) return
  d.patch.label = SPARE
  d.out.changes.push(`${d.module.code} label → ${SPARE}`)
}

function bodyOf(d: ModuleDraft, room: RoomMatch | null): string {
  const { body = d.rest } = leadPattern.exec(d.rest)?.groups ?? {}
  const text = body.trim()
  if (sparePattern.test(text)) {
    markSpare(d)
    return ""
  }
  if (!room) return text
  return text.replace(room.match, " ").replaceAll(trailingPreposition, " ")
}

function pointKey(roomId: string | null, name: string): string {
  return `${roomId ?? "none"}|${name.toLowerCase()}`
}

function newPointsFor(
  d: ModuleDraft,
  items: string[],
  roomId: string | null
): Point[] {
  const known = new Set(d.module.points.map((p) => pointKey(p.roomId, p.name)))
  return items.flatMap((item) => {
    const name = capitalize(item)
    const key = pointKey(roomId, name)
    if (known.has(key)) return []
    known.add(key)
    return [newPoint(name, guessPointKind(item), roomId)]
  })
}

function addPoints(d: ModuleDraft, points: Point[], room: RoomMatch | null) {
  if (points.length === 0) return
  d.out.ops.push({
    type: "point.add",
    panelId: d.panel.id,
    moduleId: d.module.id,
    points,
  })
  const where = room ? `${room.ref.room.name} · ` : ""
  for (const p of points) {
    d.out.changes.push(`${d.module.code} feeds ${where}${p.name} (${p.kind})`)
  }
  if (!room) {
    d.out.notes.push(
      `No room matched in “${d.clause}”. Pick one after applying.`
    )
  }
}

function applyLabel(d: ModuleDraft, points: Point[], room: RoomMatch | null) {
  const unlabelled = d.module.label === "" && !("label" in d.patch)
  if (!unlabelled || points.length === 0) return
  const prefix = room ? `${room.ref.room.name} ` : ""
  const names = points.map((p) => p.name.toLowerCase()).join(", ")
  d.patch.label = capitalize(`${prefix}${names}`.slice(0, MAX_LABEL))
  d.out.changes.push(`${d.module.code} label → ${d.patch.label}`)
}

function finish(d: ModuleDraft, pointCount: number, existed: boolean) {
  const changed = Object.keys(d.patch).length > 0
  if (changed) {
    d.out.ops.push({
      type: "module.update",
      panelId: d.panel.id,
      moduleId: d.module.id,
      patch: d.patch,
    })
  }
  if (!changed && pointCount === 0 && existed) {
    d.out.notes.push(`Nothing new to change on ${d.module.code}.`)
  }
}

export function proposeModule(ctx: ModuleClauseContext): boolean {
  const picked = pickModule(ctx.panel, ctx.clause)
  if (!picked) return false
  const codePattern = new RegExp(`\\b${escapeRegExp(picked.code)}\\b`, "iu")
  const d: ModuleDraft = {
    ...ctx,
    module: ensureModule(ctx, picked),
    rest: ctx.clause.replace(codePattern, " "),
    patch: {},
  }
  takeRcd(d)
  takeRating(d)
  const room = findRoomIn(ctx.site, d.rest)
  const roomId = room?.ref.room.id ?? null
  const points = newPointsFor(d, itemsFrom(bodyOf(d, room)), roomId)
  addPoints(d, points, room)
  applyLabel(d, points, room)
  finish(d, points.length, picked.module !== null)
  return true
}
