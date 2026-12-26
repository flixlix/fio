import { createContext, use } from "react"

import type { useFeedGestures } from "@/components/editor/use-feed-gestures"
import type { Feeding } from "@/components/editor/use-feeding"

type PanelFeeds = {
  feeding: Feeding
  gestures: ReturnType<typeof useFeedGestures>
}

export const PanelFeedsContext = createContext<PanelFeeds | null>(null)

export function useMaybePanelFeeds() {
  return use(PanelFeedsContext)
}

export function usePanelFeeds() {
  const value = useMaybePanelFeeds()
  if (!value) throw new Error("usePanelFeeds must be used on your own home.")
  return value
}
