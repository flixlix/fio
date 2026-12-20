import * as React from "react"

const REVOKE_DELAY_MS = 1000
const nonTextInputs = new Set([
  "checkbox",
  "radio",
  "button",
  "submit",
  "range",
])

export function useMediaQuery(query: string, fallback = false): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = globalThis.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => {
        mql.removeEventListener("change", onChange)
      }
    },
    [query]
  )
  return React.useSyncExternalStore(
    subscribe,
    () => globalThis.matchMedia(query).matches,
    () => fallback
  )
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target instanceof HTMLInputElement) return !nonTextInputs.has(target.type)
  return target.tagName === "TEXTAREA" || target.tagName === "SELECT"
}

export function isMod(event: KeyboardEvent | React.KeyboardEvent): boolean {
  return event.metaKey || event.ctrlKey
}

export function downloadText(
  filename: string,
  text: string,
  type = "application/json"
): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  globalThis.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, REVOKE_DELAY_MS)
}

export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/gu, "")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "")
  return slug === "" ? "site" : slug
}
