import * as React from "react"

const DRAG_DISTANCE = 6

type Press = { id: string; x: number; y: number }

type PressHandlers = {
  onDrag: (event: PointerEvent, id: string) => void
  onDrop: () => void
  onStop: () => void
}

export function switchUnder(element: Element | null): string {
  const tile = element?.closest<HTMLElement>("[data-switch-id]")
  return tile?.dataset["switchId"] ?? ""
}

function trackPointer(
  press: Press,
  controller: AbortController,
  { onDrag, onDrop, onStop }: PressHandlers
) {
  const { signal } = controller
  let moved = false
  const stop = () => {
    controller.abort()
    onStop()
  }
  const drag = (event: PointerEvent) => {
    const distance = Math.hypot(
      event.clientX - press.x,
      event.clientY - press.y
    )
    if (!moved && distance < DRAG_DISTANCE) return
    moved = true
    onDrag(event, press.id)
  }
  const drop = () => {
    if (moved) onDrop()
    stop()
  }
  const cancel = (event: KeyboardEvent) => {
    if (event.key === "Escape") stop()
  }
  globalThis.addEventListener("pointermove", drag, { signal })
  globalThis.addEventListener("pointerup", drop, { signal })
  globalThis.addEventListener("pointercancel", stop, { signal })
  globalThis.addEventListener("keydown", cancel, { signal })
}

export function usePress(enabled: boolean, handlers: PressHandlers) {
  const dragged = React.useRef(false)
  const [press, setPress] = React.useState<Press | null>(null)
  const onDrag = React.useEffectEvent(handlers.onDrag)
  const onDrop = React.useEffectEvent(handlers.onDrop)
  const onStop = React.useEffectEvent(() => {
    setPress(null)
    handlers.onStop()
  })

  React.useEffect(() => {
    const controller = new AbortController()
    if (press) {
      trackPointer(press, controller, {
        onDrag: (event, id) => {
          dragged.current = true
          onDrag(event, id)
        },
        onDrop: () => {
          onDrop()
        },
        onStop: () => {
          onStop()
        },
      })
    }
    return () => {
      controller.abort()
    }
  }, [press])

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    dragged.current = false
    if (!enabled || event.button !== 0 || event.pointerType === "touch") return
    const id = event.target instanceof Element ? switchUnder(event.target) : ""
    if (id !== "") setPress({ id, x: event.clientX, y: event.clientY })
  }

  const onClickCapture = (event: React.MouseEvent<HTMLElement>) => {
    if (!dragged.current || event.detail === 0) return
    dragged.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  return { onPointerDown, onClickCapture }
}
