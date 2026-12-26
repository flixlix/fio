import { createContext, use } from "react"

type PanelPeek = { peeked: string; peek: (key: string) => void }

export const PanelPeekContext = createContext<PanelPeek | null>(null)

export function usePanelPeek() {
  const value = use(PanelPeekContext)
  if (!value) throw new Error("usePanelPeek must be used on a home's pages.")
  return value
}
