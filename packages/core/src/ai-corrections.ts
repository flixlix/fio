import { escapeRegExp } from "./ai-text"
import type { SwitchClauseContext } from "./ai-types"
import { findSwitchByCode } from "./derive"
import type { Panel, Switch, Thing } from "./schema"
import { moveThingOps, removeThingOps } from "./thing-ops"
import { SPARE_LABEL } from "./unmapped"

type Placed = { sw: Switch; thing: Thing }

const codeToken = /\b(?<not>not\s+(?:on\s+)?)?(?<code>[A-Z]{1,4}\d{1,3})\b/giu
const target = /\b(?:to|onto|on|under)\s+(?<code>[A-Z]{1,4}\d{1,3})\b/giu
const nothing =
  /\b(?:nothing|dead|spare|unused|empty|not (?:used|in use|connected|wired))\b/iu
const denial =
  /\b(?:not|isn['’]t|aren['’]t|doesn['’]t|don['’]t|no longer|never|wrong|instead|actually)\b/iu
const removal = /\b(?:remove|delete|take off|gone|no longer|not|isn['’]t)\b/iu

function thingsIn(panel: Panel, clause: string): Placed[] {
  const found = panel.switches.flatMap((sw) =>
    sw.things
      .filter((thing) =>
        new RegExp(`\\b${escapeRegExp(thing.name)}\\b`, "iu").test(clause)
      )
      .map((thing) => ({ sw, thing }))
  )
  const longest = Math.max(0, ...found.map((p) => p.thing.name.length))
  return found.filter((p) => p.thing.name.length === longest)
}

function targetIn(panel: Panel, clause: string): Switch | null {
  const denied = new Set(
    [...clause.matchAll(codeToken)]
      .filter((m) => typeof m.groups?.["not"] === "string")
      .map((m) => m.groups?.["code"]?.toUpperCase())
  )
  for (const m of clause.matchAll(target)) {
    const { code = "" } = m.groups ?? {}
    const sw = findSwitchByCode(panel, code)
    if (sw && !denied.has(code.toUpperCase())) return sw
  }
  return null
}

function switchesIn(panel: Panel, clause: string): Switch[] {
  return [...clause.matchAll(codeToken)].flatMap((m) => {
    const sw = findSwitchByCode(panel, m.groups?.["code"] ?? "")
    return sw ? [sw] : []
  })
}

function proposeMove(ctx: SwitchClauseContext, placed: Placed[]): boolean {
  const to = targetIn(ctx.panel, ctx.clause)
  if (!to || to.type === "rcd") return false
  const named = switchesIn(ctx.panel, ctx.clause)
  const elsewhere = placed.filter((p) => p.sw.id !== to.id)
  const from =
    elsewhere.find((p) => named.some((sw) => sw.id === p.sw.id)) ??
    (elsewhere.length === 1 ? elsewhere[0] : null)
  if (!from) return false
  ctx.out.ops.push(...moveThingOps({ panelId: ctx.panel.id, ...from }, to))
  ctx.out.changes.push(
    `${from.thing.name} moves from ${from.sw.code} to ${to.code}`
  )
  return true
}

function proposeRemoval(ctx: SwitchClauseContext, placed: Placed[]): boolean {
  if (!removal.test(ctx.clause)) return false
  const [sw] = switchesIn(ctx.panel, ctx.clause)
  const hit = placed.find((p) => p.sw.id === sw?.id)
  if (!hit) return false
  ctx.out.ops.push(...removeThingOps({ panelId: ctx.panel.id, ...hit }))
  ctx.out.changes.push(`${hit.thing.name} comes off ${hit.sw.code}`)
  return true
}

function proposeSpare(ctx: SwitchClauseContext): boolean {
  const [sw] = switchesIn(ctx.panel, ctx.clause)
  if (!sw || !nothing.test(ctx.clause)) return false
  if (sw.things.length > 0) {
    const names = sw.things.map((t) => t.name).join(", ")
    ctx.out.notes.push(
      `${sw.code} still has ${names}. Take that off first, then mark it as spare.`
    )
    return true
  }
  if (sw.label === SPARE_LABEL) {
    ctx.out.notes.push(`${sw.code} is already marked as spare.`)
    return true
  }
  ctx.out.ops.push({
    type: "switch.update",
    panelId: ctx.panel.id,
    switchId: sw.id,
    patch: { label: SPARE_LABEL },
  })
  ctx.out.changes.push(`${sw.code} is spare`)
  return true
}

export function proposeCorrection(ctx: SwitchClauseContext): boolean {
  const placed = thingsIn(ctx.panel, ctx.clause)
  if (proposeMove(ctx, placed)) return true
  if (proposeRemoval(ctx, placed)) return true
  if (proposeSpare(ctx)) return true
  if (!denial.test(ctx.clause)) return false
  ctx.out.notes.push(
    `Didn't understand “${ctx.clause}”. Try “Dishwasher is on F8”.`
  )
  return true
}
