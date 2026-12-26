export type DropPlace = {
  row: number
  index: number
  mark: { x: number; y: number; height: number }
}

const EDGE = 0.25

export function onTileEdge(tile: HTMLElement, x: number) {
  const box = tile.getBoundingClientRect()
  const at = (x - box.left) / box.width
  return at < EDGE || at > 1 - EDGE
}

function rowAt(board: Element, y: number) {
  return [...board.querySelectorAll<HTMLElement>("[data-panel-row]")].find(
    (row) => {
      const box = row.getBoundingClientRect()
      return y >= box.top && y <= box.bottom
    }
  )
}

export function dropPlace(
  { clientX, clientY }: PointerEvent,
  dragged: string
): DropPlace | null {
  const board = document
    .querySelector(`[data-switch-id="${dragged}"]`)
    ?.closest("[data-panel-board]")
  const within = document
    .elementFromPoint(clientX, clientY)
    ?.closest("[data-panel-board]")
  const row = board && within === board ? rowAt(board, clientY) : null
  if (!row) return null
  const others = [
    ...row.querySelectorAll<HTMLElement>("[data-switch-id]"),
  ].filter((tile) => tile.dataset["switchId"] !== dragged)
  const boxes = others.map((tile) => tile.getBoundingClientRect())
  const index = boxes.filter((box) => clientX > box.left + box.width / 2).length
  const next = boxes[index]
  const area = row.getBoundingClientRect()
  return {
    row: Number(row.dataset["panelRow"]),
    index,
    mark: {
      x: next ? next.left : (boxes.at(-1)?.right ?? clientX),
      y: area.top,
      height: area.height,
    },
  }
}
