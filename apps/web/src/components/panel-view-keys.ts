import type { KeyboardEvent } from "react"

const NAV_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
])

function rowOf(el: HTMLElement) {
  return Number(el.dataset["row"])
}

function colOf(el: HTMLElement) {
  return Number(el.dataset["col"])
}

function verticalTarget(all: HTMLElement[], current: HTMLElement, up: boolean) {
  const rows = [...new Set(all.map((el) => rowOf(el)))]
  const target = rows[rows.indexOf(rowOf(current)) + (up ? -1 : 1)]
  const inRow = all.filter((el) => rowOf(el) === target)
  return (
    inRow.findLast((el) => colOf(el) <= colOf(current)) ?? inRow.at(0) ?? null
  )
}

function focusTarget(key: string, all: HTMLElement[], current: HTMLElement) {
  const i = all.indexOf(current)
  if (key === "ArrowLeft") return all.at(Math.max(0, i - 1)) ?? null
  if (key === "ArrowRight") return all[i + 1] ?? null
  if (key === "Home") return all.at(0) ?? null
  if (key === "End") return all.at(-1) ?? null
  return verticalTarget(all, current, key === "ArrowUp")
}

export function moveFocus(event: KeyboardEvent<HTMLAnchorElement>) {
  if (!NAV_KEYS.has(event.key)) return
  const current = event.currentTarget
  const root = current.closest("[data-panel]")
  if (!root) return
  const all = [...root.querySelectorAll<HTMLElement>("[data-switch]")]
  const next = focusTarget(event.key, all, current)
  if (!next) return
  event.preventDefault()
  next.focus()
  next.scrollIntoView({ block: "nearest", inline: "nearest" })
}
