import * as React from "react"

import { useEditor } from "@/lib/editor"
import { dropPlace, onTileEdge } from "./drop-place"
import type { DropPlace } from "./drop-place"
import type { Feeding, PickMode } from "./use-feeding"
import { switchUnder, usePress } from "./use-press"

type Target = { switchId: string } | { slot: PickMode } | { place: DropPlace }

export type DragState = { id: string; target: Target | null }

function overTile(
  event: PointerEvent,
  dragged: string,
  canMove: boolean
): Target | null {
  const tile = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest<HTMLElement>("[data-switch-id]")
  if (!tile || (canMove && onTileEdge(tile, event.clientX))) return null
  const switchId = switchUnder(tile)
  return switchId === dragged ? null : { switchId }
}

function overGap(
  event: PointerEvent,
  dragged: string,
  canMove: boolean
): Target | null {
  const place = canMove ? dropPlace(event, dragged) : null
  return place && { place }
}

function targetAt(
  event: PointerEvent,
  dragged: string,
  canMove: boolean
): Target | null {
  const under = document.elementFromPoint(event.clientX, event.clientY)
  const slot = under?.closest<HTMLElement>("[data-feed-slot]")
  if (slot) return { slot: slot.dataset["feedSlot"] === "by" ? "by" : "feeds" }
  return overTile(event, dragged, canMove) ?? overGap(event, dragged, canMove)
}

export function linkOf(drag: DragState, shownId: string | null) {
  const { id, target } = drag
  if (!target || "place" in target) return null
  if ("switchId" in target) return { feederId: target.switchId, fedId: id }
  if (shownId === null || shownId === id) return null
  return target.slot === "by"
    ? { feederId: id, fedId: shownId }
    : { feederId: shownId, fedId: id }
}

function useMoveTo() {
  const { site, run } = useEditor()
  return ({ id, target }: DragState) => {
    const panel = site.panels.find((p) => p.switches.some((m) => m.id === id))
    if (!panel || !target || !("place" in target)) return
    const { row, index } = target.place
    const sw = panel.switches.find((m) => m.id === id)
    const at = panel.switches
      .filter((m) => m.row === row)
      .findIndex((m) => m.id === id)
    if (at === index) return
    run(
      { type: "switch.move", panelId: panel.id, switchId: id, row, index },
      { undoLabel: `Moved ${sw?.code ?? ""}` }
    )
  }
}

export function useFeedGestures(
  feeding: Feeding,
  shownId: string | null,
  canMove: boolean
) {
  const moveTo = useMoveTo()
  const tip = React.useRef<HTMLDivElement>(null)
  const [drag, setDrag] = React.useState<DragState | null>(null)
  const [swept, setSwept] = React.useState<string[]>([])

  const sweepOver = (event: PointerEvent, from: string) => {
    const id = switchUnder(
      document.elementFromPoint(event.clientX, event.clientY)
    )
    setSwept((ids) => [...new Set([from, ...ids, id || from])])
  }

  const dragOver = (event: PointerEvent, id: string) => {
    tip.current?.style.setProperty("--x", `${event.clientX}px`)
    tip.current?.style.setProperty("--y", `${event.clientY}px`)
    setDrag({ id, target: targetAt(event, id, canMove) })
  }

  const handlers = usePress(feeding.mode !== "by", {
    onDrag: feeding.mode === "feeds" ? sweepOver : dragOver,
    onDrop: () => {
      feeding.pick(swept)
      const link = drag && linkOf(drag, shownId)
      if (link) feeding.feed(link.feederId, [link.fedId])
      else if (drag) moveTo(drag)
    },
    onStop: () => {
      setDrag(null)
      setSwept([])
    },
  })

  return { drag, swept, tip, handlers }
}
