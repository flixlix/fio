export function focusSwitchTile(id: string) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-switch-id="${id}"]`)?.focus()
  })
}

export function moveTileFocus(from: HTMLElement, delta: number) {
  const board = from.closest("[data-panel-board]")
  if (!board) return
  const tiles = [...board.querySelectorAll<HTMLElement>("[data-switch-id]")]
  const i = tiles.indexOf(from)
  tiles[Math.max(0, Math.min(tiles.length - 1, i + delta))]?.focus()
}

function tileAt(row: HTMLElement | undefined, index: number) {
  const tiles = [
    ...(row?.querySelectorAll<HTMLElement>("[data-switch-id]") ?? []),
  ]
  return tiles[Math.min(index, tiles.length - 1)]
}

export function moveTileFocusRow(from: HTMLElement, delta: number) {
  const board = from.closest("[data-panel-board]")
  const row = from.closest<HTMLElement>("[data-panel-row]")
  if (!board || !row) return
  const rows = [...board.querySelectorAll<HTMLElement>("[data-panel-row]")]
  const index = [...row.querySelectorAll("[data-switch-id]")].indexOf(from)
  for (
    let i = rows.indexOf(row) + delta;
    i >= 0 && i < rows.length;
    i += delta
  ) {
    const target = tileAt(rows[i], index)
    if (target) {
      target.focus()
      return
    }
  }
}
