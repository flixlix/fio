import * as React from "react"

import type { EditorStore } from "@/lib/editor-store"

export type SaveState = "saved" | "saving" | "error"

export type EditorContextValue = {
  store: EditorStore
  saveState: SaveState
  discard: () => void
}

export const EditorContext = React.createContext<EditorContextValue | null>(
  null
)
