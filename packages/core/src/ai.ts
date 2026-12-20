import { newModule, newPoint } from "./actions"
import { expandNumbers } from "./codes"
import { allRooms, findModuleByCode, type RoomRef } from "./derive"
import { applyOps, type ModulePatch, type Op, type PortPatch } from "./ops"
import type { Module, Panel, PointKind, Site } from "./schema"

export interface AiEditRequest {
  site: Site
  text: string
  panelId?: string
  cabinetId?: string
  signal?: AbortSignal
}

export interface AiEditProposal {
  ops: Op[]
  changes: string[]
  notes: string[]
}

export interface AiEditor {
  propose(request: AiEditRequest): Promise<AiEditProposal>
}

const lightWords =
  /\b(lights?|lamps?|ceiling|spots?|spotlights?|led|leds|pendant|chandelier|sconces?|downlights?|lighting)\b/i
const socketWords = /\b(sockets?|outlets?|plugs?|receptacles?|power points?)\b/i
const fillerWords =
  /^(the|a|an|all|also|some|two|three|both|its|their|my|our)\s+/i
const deviceRename: Record<string, string> = {
  ap: "Wi-Fi access point",
  "access point": "Wi-Fi access point",
  wifi: "Wi-Fi access point",
  "wi-fi": "Wi-Fi access point",
  tv: "TV",
  pc: "PC",
  nas: "NAS",
}

export function guessPointKind(text: string): PointKind {
  if (socketWords.test(text)) return "socket"
  if (lightWords.test(text)) return "light"
  return "appliance"
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function roomPattern(name: string) {
  const base = escapeRegExp(name.toLowerCase()).replace(/'/g, "['’]?")
  const short = name.toLowerCase().endsWith(" room")
    ? `|${escapeRegExp(name.toLowerCase().slice(0, -5))}`
    : ""
  return new RegExp(`\\b(?:${base}${short})(?:['’]s)?\\b`, "i")
}

function findRoomIn(
  site: Site,
  text: string
): { ref: RoomRef; match: string } | null {
  let best: { ref: RoomRef; match: string } | null = null
  for (const ref of allRooms(site)) {
    const m = roomPattern(ref.room.name).exec(text)
    if (m && (!best || m[0].length > best.match.length))
      best = { ref, match: m[0] }
  }
  return best
}

function splitClauses(text: string): string[] {
  return text
    .split(/\n+|;|(?<=[a-z0-9)])\.\s+|\.$/i)
    .map((s) => s.trim())
    .filter(Boolean)
}

function cleanItem(raw: string): string {
  let s = raw.trim().replace(/^[:=,\s-]+|[.,\s]+$/g, "")
  for (let i = 0; i < 3; i++) s = s.replace(fillerWords, "")
  return s.trim()
}

function itemsFrom(text: string): string[] {
  return text
    .split(/,|\band\b|&|\+|\bplus\b|\bwith\b/i)
    .map(cleanItem)
    .filter((s) => s.length > 1)
}

const codeToken = /\b([A-Z]{1,4}\d{1,3})\b/gi
const ratingToken = /\b(\d?×?[BCD]\d{1,2})(?:\s*A)?\b/i

function pickModule(
  panel: Panel,
  text: string
): { code: string; module: Module | null } | null {
  const tokens = [...text.matchAll(codeToken)].flatMap((m) =>
    m[1] ? [m[1]] : []
  )
  for (const t of tokens) {
    const m = findModuleByCode(panel, t)
    if (m) return { code: m.code, module: m }
  }
  for (const t of tokens) {
    if (/^[BCD]\d{1,2}$/i.test(t)) continue
    if (/^(port|jack)\d+$/i.test(t)) continue
    return { code: t.toUpperCase(), module: null }
  }
  return null
}

function proposePorts(
  site: Site,
  cabinetId: string | undefined,
  clause: string,
  out: AiEditProposal
) {
  const cabinet =
    site.cabinets.find((c) => c.id === cabinetId) ?? site.cabinets[0]
  const m =
    /\bports?\s*#?\s*(\d+(?:\s*(?:-|–|to|\.\.)\s*\d+)?(?:\s*(?:,|and)\s*\d+)*)/i.exec(
      clause
    )
  if (!m) return false
  if (!cabinet) {
    out.notes.push(
      `“${clause}” mentions a port, but there is no network cabinet yet.`
    )
    return true
  }
  const ns = expandNumbers((m[1] ?? "").replace(/\band\b/gi, ","))
  let rest = clause.replace(m[0], " ")
  const patch: PortPatch = {}
  const room = findRoomIn(site, rest)
  if (room) {
    patch.roomId = room.ref.room.id
    rest = rest.replace(room.match, " ")
  }
  if (/\bpoe\b/i.test(rest)) {
    patch.poe = true
    rest = rest.replace(/\b(with\s+)?poe\b/gi, " ")
  }
  const jack = /\bjack\s+([\w-]+(?:\s+(?:left|right|top|bottom))?)/i.exec(rest)
  if (jack) {
    patch.jack = capitalize(jack[1] ?? "")
    rest = rest.replace(jack[0], " ")
  }
  const device = cleanItem(
    rest
      .replace(
        /\b(is|are|goes|go|leads|lead|to|in|at|for|the|connected|on)\b/gi,
        " "
      )
      .replace(/[,:]/g, " ")
      .replace(/\s+/g, " ")
  )
  if (device) {
    const key = device.toLowerCase()
    if (!patch.jack && /^(ceiling|desk|wall|window|counter)\b/i.test(device))
      patch.jack = capitalize(device)
    else patch.device = deviceRename[key] ?? capitalize(device)
  }
  if (!Object.keys(patch).length) {
    out.notes.push(`Not sure what to change on port ${ns.join(", ")}.`)
    return true
  }
  for (const n of ns) {
    out.ops.push({ type: "port.set", cabinetId: cabinet.id, n, patch })
    const parts = [
      patch.roomId && room ? room.ref.room.name : null,
      patch.jack ? `jack ${patch.jack}` : null,
      patch.device,
      patch.poe ? "PoE" : null,
    ].filter(Boolean)
    out.changes.push(`Port ${n} → ${parts.join(" · ")}`)
  }
  return true
}

function proposeModule(
  site: Site,
  panel: Panel,
  clause: string,
  out: AiEditProposal
) {
  const picked = pickModule(panel, clause)
  if (!picked) return false
  let module = picked.module
  let rest = clause.replace(
    new RegExp(`\\b${escapeRegExp(picked.code)}\\b`, "i"),
    " "
  )
  if (!module) {
    const row = Math.max(1, panel.rowCount)
    module = newModule(picked.code, row)
    out.ops.push({ type: "module.add", panelId: panel.id, modules: [module] })
    out.changes.push(`Add ${module.code} to row ${row}`)
  }
  const patch: ModulePatch = {}
  const rcdMatch =
    /\b(?:behind|on|under|via|after|protected by|rcd)\s+([A-Z]{1,4}\s?\d{1,3})\b/i.exec(
      rest
    )
  if (rcdMatch) {
    const rcd = findModuleByCode(panel, (rcdMatch[1] ?? "").replace(/\s/g, ""))
    if (rcd?.type === "rcd" && module.type !== "rcd") {
      if (module.rcdId !== rcd.id) {
        patch.rcdId = rcd.id
        out.changes.push(`${module.code} sits behind ${rcd.code}`)
      }
      rest = rest.replace(rcdMatch[0], " ")
    }
  }
  const rating = ratingToken.exec(rest)
  const ratingText = rating?.[1]?.toUpperCase().replace("X", "×") ?? ""
  if (rating && ratingText && ratingText !== module.rating.toUpperCase()) {
    patch.rating = ratingText
    out.changes.push(`${module.code} rating → ${patch.rating}`)
    rest = rest.replace(rating[0], " ")
  } else if (rating) rest = rest.replace(rating[0], " ")
  const room = findRoomIn(site, rest)
  const lead = /\b(?:is|are|feeds|powers|supplies|for|=|:)\s*(.*)$/i.exec(rest)
  let body = (lead?.[1] ?? rest).trim()
  if (/^spare\b/i.test(body) || /^(unused|free|empty)\b/i.test(body)) {
    if (module.label !== "Spare") {
      patch.label = "Spare"
      out.changes.push(`${module.code} label → Spare`)
    }
    body = ""
  }
  if (room)
    body = body
      .replace(room.match, " ")
      .replace(/\b(in|of)\s+(the\s+)?(?=[,.]|$)/gi, " ")
  const items = itemsFrom(body)
  const added: string[] = []
  const known = new Set(
    module.points.map((p) => `${p.roomId}|${p.name.toLowerCase()}`)
  )
  const points = items.flatMap((item) => {
    const kind = guessPointKind(item)
    const name = capitalize(item)
    const key = `${room?.ref.room.id ?? null}|${name.toLowerCase()}`
    if (known.has(key)) return []
    known.add(key)
    added.push(name.toLowerCase())
    return [newPoint(name, kind, room?.ref.room.id ?? null)]
  })
  if (points.length) {
    out.ops.push({
      type: "point.add",
      panelId: panel.id,
      moduleId: module.id,
      points,
    })
    for (const p of points)
      out.changes.push(
        `${module.code} feeds ${room ? `${room.ref.room.name} · ` : ""}${p.name} (${p.kind})`
      )
    if (!room)
      out.notes.push(`No room matched in “${clause}”. Pick one after applying.`)
  }
  if (!module.label && !patch.label && added.length) {
    const label =
      `${room ? `${room.ref.room.name} ` : ""}${added.join(", ")}`.slice(0, 60)
    patch.label = capitalize(label)
    out.changes.push(`${module.code} label → ${patch.label}`)
  }
  if (Object.keys(patch).length)
    out.ops.push({
      type: "module.update",
      panelId: panel.id,
      moduleId: module.id,
      patch,
    })
  if (!points.length && !Object.keys(patch).length && picked.module)
    out.notes.push(`Nothing new to change on ${module.code}.`)
  return true
}

export function proposeEdits(request: AiEditRequest): AiEditProposal {
  const out: AiEditProposal = { ops: [], changes: [], notes: [] }
  const { site } = request
  for (const clause of splitClauses(request.text)) {
    let working = site
    try {
      working = applyOps(site, out.ops)
    } catch {
      working = site
    }
    if (proposePorts(working, request.cabinetId, clause, out)) continue
    const panel =
      working.panels.find((p) => p.id === request.panelId) ?? working.panels[0]
    if (panel && proposeModule(working, panel, clause, out)) continue
    out.notes.push(`Couldn't tell which breaker or port “${clause}” is about.`)
  }
  return out
}

export function createMockAiEditor(
  options: { delayMs?: number } = {}
): AiEditor {
  const delay = options.delayMs ?? 450
  return {
    async propose(request) {
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(resolve, delay)
        request.signal?.addEventListener("abort", () => {
          clearTimeout(t)
          reject(new DOMException("Aborted", "AbortError"))
        })
      })
      return proposeEdits(request)
    },
  }
}
