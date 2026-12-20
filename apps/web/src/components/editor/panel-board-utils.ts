import type { Panel } from "@workspace/core"

export const rcdTones = [
  "bg-primary text-primary-foreground",
  "bg-foreground text-background",
  "bg-chart-1 text-foreground",
  "bg-destructive text-primary-foreground",
  "bg-muted-foreground text-background",
] as const

export function rcdToneMap(panel: Panel) {
  const map = new Map<string, string>()
  const rcds = panel.modules.filter((m) => m.type === "rcd")
  for (const [i, m] of rcds.entries()) {
    map.set(m.id, rcdTones[i % rcdTones.length] ?? rcdTones[0])
  }
  return map
}

export function focusModuleTile(id: string) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-module-id="${id}"]`)?.focus()
  })
}

export function moveTileFocus(from: HTMLElement, delta: number) {
  const board = from.closest("[data-panel-board]")
  if (!board) return
  const tiles = [...board.querySelectorAll<HTMLElement>("[data-module-id]")]
  const i = tiles.indexOf(from)
  tiles[Math.max(0, Math.min(tiles.length - 1, i + delta))]?.focus()
}

function tileAt(row: HTMLElement | undefined, index: number) {
  const tiles = [
    ...(row?.querySelectorAll<HTMLElement>("[data-module-id]") ?? []),
  ]
  return tiles[Math.min(index, tiles.length - 1)]
}

export function moveTileFocusRow(from: HTMLElement, delta: number) {
  const board = from.closest("[data-panel-board]")
  const row = from.closest<HTMLElement>("[data-panel-row]")
  if (!board || !row) return
  const rows = [...board.querySelectorAll<HTMLElement>("[data-panel-row]")]
  const index = [...row.querySelectorAll("[data-module-id]")].indexOf(from)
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
