import { createContext, use } from "react"

import type { SiteIndex } from "@/data/site-index"

export type SiteContextValue = {
  siteId: string
  params: { siteId: string }
  index: SiteIndex
  openPalette: () => void
}

export const SiteContext = createContext<SiteContextValue | null>(null)

export function useSite() {
  const value = use(SiteContext)
  if (!value) throw new Error("useSite must be used inside a site route.")
  return value
}
