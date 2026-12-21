import * as React from "react"
import { addModulesOp, duplicateModuleOp, expandCodes } from "@workspace/core"
import type { Module, Panel } from "@workspace/core"
import { toast } from "@workspace/ui/components/toast"

import { useEditor } from "@/lib/editor"
import { isMod } from "@/lib/hooks"
import {
  focusModuleTile,
  moveTileFocus,
  moveTileFocusRow,
} from "./panel-board-utils"

export const END_OF_ROW = 999

type Run = ReturnType<typeof useEditor>["run"]

type KeyContext = {
  event: React.KeyboardEvent<HTMLButtonElement>
  module: Module
  panel: Panel
  run: Run
  onSelect: (id: string | null) => void
  rowModules: Module[]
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

function moveModule(ctx: KeyContext, row: number, index: number) {
  ctx.run({
    type: "module.move",
    panelId: ctx.panel.id,
    moduleId: ctx.module.id,
    row,
    index,
  })
  focusModuleTile(ctx.module.id)
}

function reorderInRow(ctx: KeyContext) {
  const delta = horizontal(ctx.event.key)
  if (!ctx.event.altKey || delta === 0) return false
  ctx.event.preventDefault()
  const next = ctx.index + delta
  if (next >= 0 && next < ctx.rowModules.length) {
    moveModule(ctx, ctx.module.row, next)
  }
  return true
}

function changeRow(ctx: KeyContext) {
  const delta = vertical(ctx.event.key)
  if (!ctx.event.altKey || delta === 0) return false
  ctx.event.preventDefault()
  const row = ctx.module.row + delta
  if (row >= 1) moveModule(ctx, row, END_OF_ROW)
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

function removeModule(ctx: KeyContext) {
  if (ctx.event.key !== "Delete" && ctx.event.key !== "Backspace") return false
  ctx.event.preventDefault()
  const isLast = ctx.index === ctx.rowModules.length - 1
  moveTileFocus(ctx.event.currentTarget, isLast ? -1 : 1)
  ctx.run(
    {
      type: "module.remove",
      panelId: ctx.panel.id,
      moduleIds: [ctx.module.id],
    },
    { undoLabel: `Deleted ${ctx.module.code}` }
  )
  ctx.onSelect(null)
  return true
}

function duplicateModule(ctx: KeyContext) {
  const { event } = ctx
  if (event.key.toLowerCase() !== "d" || isMod(event) || event.altKey) {
    return false
  }
  event.preventDefault()
  const op = duplicateModuleOp(ctx.panel, ctx.module.id)
  if (op?.type !== "module.add" || !ctx.run(op)) return true
  const [copy] = op.modules
  if (copy) {
    ctx.onSelect(copy.id)
    focusModuleTile(copy.id)
  }
  return true
}

const keyHandlers = [
  reorderInRow,
  changeRow,
  moveFocus,
  removeModule,
  duplicateModule,
]

export function useModuleKeys(
  panel: Panel | null,
  onSelect: (id: string | null) => void
) {
  const { run } = useEditor()
  return React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, module: Module) => {
      if (!panel) return
      const rowModules = panel.modules.filter((x) => x.row === module.row)
      const index = rowModules.findIndex((x) => x.id === module.id)
      const ctx = { event, module, panel, run, onSelect, rowModules, index }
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
  const { op, skipped, added } = addModulesOp(panel, codes, { row })
  if (skipped.length > 0) {
    toast.warning(`Already on the panel: ${skipped.join(", ")}`)
  }
  if (!op) return skipped.length > 0
  run(op)
  const [first] = added
  const what =
    added.length === 1 && first ? first.code : `${added.length} modules`
  toast(`Added ${what}`)
  return true
}

export function rangeLabel(mods: Module[]) {
  if (mods.length === 0) return "nothing yet"
  return mods.map((m) => m.code).join(", ")
}
