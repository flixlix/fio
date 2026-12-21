import * as React from "react"
import { addSwitchesOp, duplicateSwitchOp, expandCodes } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { toast } from "@workspace/ui/components/toast"

import { useEditor } from "@/lib/editor"
import { isMod } from "@/lib/hooks"
import {
  focusSwitchTile,
  moveTileFocus,
  moveTileFocusRow,
} from "./panel-board-utils"

export const END_OF_ROW = 999

type Run = ReturnType<typeof useEditor>["run"]

type KeyContext = {
  event: React.KeyboardEvent<HTMLButtonElement>
  sw: Switch
  panel: Panel
  run: Run
  onSelect: (id: string | null) => void
  rowSwitches: Switch[]
  index: number
}

export function usePanel(panelId: string | undefined) {
  const { site } = useEditor()
  return site.panels.find((p) => p.id === panelId) ?? site.panels[0] ?? null
}

export function readCodes(text: string): string[] | null {
  try {
    return expandCodes(text)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Couldn't read that")
    return null
  }
}

function direction(key: string, back: string, forward: string) {
  if (key === back) return -1
  if (key === forward) return 1
  return 0
}

function horizontal(key: string) {
  return direction(key, "ArrowLeft", "ArrowRight")
}

function vertical(key: string) {
  return direction(key, "ArrowUp", "ArrowDown")
}

function moveSwitch(ctx: KeyContext, row: number, index: number) {
  ctx.run({
    type: "switch.move",
    panelId: ctx.panel.id,
    switchId: ctx.sw.id,
    row,
    index,
  })
  focusSwitchTile(ctx.sw.id)
}

function reorderInRow(ctx: KeyContext) {
  const delta = horizontal(ctx.event.key)
  if (!ctx.event.altKey || delta === 0) return false
  ctx.event.preventDefault()
  const next = ctx.index + delta
  if (next >= 0 && next < ctx.rowSwitches.length) {
    moveSwitch(ctx, ctx.sw.row, next)
  }
  return true
}

function changeRow(ctx: KeyContext) {
  const delta = vertical(ctx.event.key)
  if (!ctx.event.altKey || delta === 0) return false
  ctx.event.preventDefault()
  const row = ctx.sw.row + delta
  if (row >= 1) moveSwitch(ctx, row, END_OF_ROW)
  return true
}

function moveFocus(ctx: KeyContext) {
  const across = horizontal(ctx.event.key)
  const down = vertical(ctx.event.key)
  if (across !== 0) {
    ctx.event.preventDefault()
    moveTileFocus(ctx.event.currentTarget, across)
    return true
  }
  if (down !== 0) {
    ctx.event.preventDefault()
    moveTileFocusRow(ctx.event.currentTarget, down)
    return true
  }
  return false
}

function removeSwitch(ctx: KeyContext) {
  if (ctx.event.key !== "Delete" && ctx.event.key !== "Backspace") return false
  ctx.event.preventDefault()
  const isLast = ctx.index === ctx.rowSwitches.length - 1
  moveTileFocus(ctx.event.currentTarget, isLast ? -1 : 1)
  ctx.run(
    {
      type: "switch.remove",
      panelId: ctx.panel.id,
      switchIds: [ctx.sw.id],
    },
    { undoLabel: `Deleted ${ctx.sw.code}` }
  )
  ctx.onSelect(null)
  return true
}

function duplicateSwitch(ctx: KeyContext) {
  const { event } = ctx
  if (event.key.toLowerCase() !== "d" || isMod(event) || event.altKey) {
    return false
  }
  event.preventDefault()
  const op = duplicateSwitchOp(ctx.panel, ctx.sw.id)
  if (op?.type !== "switch.add" || !ctx.run(op)) return true
  const [copy] = op.switches
  if (copy) {
    ctx.onSelect(copy.id)
    focusSwitchTile(copy.id)
  }
  return true
}

const keyHandlers = [
  reorderInRow,
  changeRow,
  moveFocus,
  removeSwitch,
  duplicateSwitch,
]

export function useSwitchKeys(
  panel: Panel | null,
  onSelect: (id: string | null) => void
) {
  const { run } = useEditor()
  return React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, sw: Switch) => {
      if (!panel) return
      const rowSwitches = panel.switches.filter((x) => x.row === sw.row)
      const index = rowSwitches.findIndex((x) => x.id === sw.id)
      const ctx = { event, sw, panel, run, onSelect, rowSwitches, index }
      keyHandlers.some((handler) => handler(ctx))
    },
    [panel, run, onSelect]
  )
}

export function addCodesToRow(
  { panel, run, row }: { panel: Panel; run: Run; row: number },
  text: string
) {
  const codes = readCodes(text)
  if (codes === null) return false
  const { op, skipped, added } = addSwitchesOp(panel, codes, { row })
  if (skipped.length > 0) {
    toast.warning(`Already on the panel: ${skipped.join(", ")}`)
  }
  if (!op) return skipped.length > 0
  run(op)
  const [first] = added
  const what =
    added.length === 1 && first ? first.code : `${added.length} switches`
  toast(`Added ${what}`)
  return true
}

export function rangeLabel(mods: Switch[]) {
  if (mods.length === 0) return "nothing yet"
  return mods.map((m) => m.code).join(", ")
}
