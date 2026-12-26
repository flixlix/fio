import * as React from "react"

import type { Feeding, PickMode } from "./use-feeding"
import { switchUnder, usePress } from "./use-press"

type Target = { switchId: string } | { slot: PickMode }

export type DragState = { id: string; target: Target | null }

function targetAt(event: PointerEvent, dragged: string): Target | null {
  const under = document.elementFromPoint(event.clientX, event.clientY)
  const slot = under?.closest<HTMLElement>("[data-feed-slot]")
  if (slot) return { slot: slot.dataset["feedSlot"] === "by" ? "by" : "feeds" }
  const switchId = switchUnder(under)
  return switchId === "" || switchId === dragged ? null : { switchId }
}

export function linkOf(drag: DragState, shownId: string | null) {
  const { id, target } = drag
  if (!target) return null
  if ("switchId" in target) return { feederId: target.switchId, fedId: id }
  if (shownId === null || shownId === id) return null
  return target.slot === "by"
    ? { feederId: id, fedId: shownId }
    : { feederId: shownId, fedId: id }
}

export function useFeedGestures(feeding: Feeding, shownId: string | null) {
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
    setDrag({ id, target: targetAt(event, id) })
  }

  const handlers = usePress(feeding.mode !== "by", {
    onDrag: feeding.mode === "feeds" ? sweepOver : dragOver,
    onDrop: () => {
      feeding.pick(swept)
      const link = drag && linkOf(drag, shownId)
      if (link) feeding.feed(link.feederId, [link.fedId])
    },
    onStop: () => {
      setDrag(null)
      setSwept([])
    },
  })

  return { drag, swept, tip, handlers }
}
