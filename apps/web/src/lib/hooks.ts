import * as React from "react"
import { exportSite, slugify } from "@workspace/core"
import type { Site } from "@workspace/core"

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

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange)
  return () => {
    document.removeEventListener("visibilitychange", onChange)
  }
}

export function usePageVisible(): boolean {
  return React.useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "visible",
    () => true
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

export function downloadSite(site: Site): void {
  const url = URL.createObjectURL(
    new Blob([exportSite(site)], { type: "application/json" })
  )
  const a = document.createElement("a")
  a.href = url
  a.download = `${slugify(site.name) || "site"}.fio.json`
  document.body.append(a)
  a.click()
  a.remove()
  globalThis.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, REVOKE_DELAY_MS)
}
