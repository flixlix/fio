import { createContext, use } from "react"

import type { SiteIndex } from "@workspace/core"

export type SiteContextValue = {
  siteId: string
  params: { siteId: string }
  index: SiteIndex
  canEdit: boolean
  openPalette: () => void
}

export const SiteContext = createContext<SiteContextValue | null>(null)

export function useSite() {
  const value = use(SiteContext)
  if (!value) throw new Error("useSite must be used inside a site route.")
  return value
}
