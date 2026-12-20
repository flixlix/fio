import * as React from "react"
import { OpError, type Op, type Site } from "@workspace/core"
import { toast } from "@workspace/ui/components/toast"

import {
  createEditorStore,
  type DispatchOptions,
  type EditorStore,
} from "@/lib/editor-store"
import { getRepository, rememberSite } from "@/lib/repository"

export type SaveState = "saved" | "saving" | "error"

interface EditorContextValue {
  store: EditorStore
  saveState: SaveState
  discard: () => void
}

const EditorContext = React.createContext<EditorContextValue | null>(null)

export function EditorProvider({
  site,
  children,
}: {
  site: Site
  children: React.ReactNode
}) {
  const [store] = React.useState(() => createEditorStore(site))
  const [saveState, setSaveState] = React.useState<SaveState>("saved")
  const discarded = React.useRef(false)
  const state = React.useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getState
  )

  React.useEffect(() => {
    rememberSite(site.id)
  }, [site.id])

  React.useEffect(() => {
    if (state.version === 0 || discarded.current) return
    setSaveState("saving")
    const handle = window.setTimeout(() => {
      if (discarded.current) return
      getRepository()
        .save(state.site)
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("error"))
    }, 350)
    return () => window.clearTimeout(handle)
  }, [state.version, state.site])

  React.useEffect(() => {
    const flush = () => {
      if (store.getState().version > 0 && !discarded.current)
        void getRepository().save(store.getState().site)
    }
    window.addEventListener("pagehide", flush)
    return () => {
      window.removeEventListener("pagehide", flush)
      flush()
    }
  }, [store])

  const discard = React.useCallback(() => {
    discarded.current = true
  }, [])
  const value = React.useMemo(
    () => ({ store, saveState, discard }),
    [store, saveState, discard]
  )
  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  )
}

export interface RunOptions extends DispatchOptions {
  undoLabel?: string
}

export function useEditor() {
  const ctx = React.useContext(EditorContext)
  if (!ctx) throw new Error("useEditor must be used inside EditorProvider")
  const { store, saveState, discard } = ctx
  const state = React.useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getState
  )

  const undo = React.useCallback(() => {
    if (!store.undo()) toast("Nothing to undo")
  }, [store])

  const redo = React.useCallback(() => {
    if (!store.redo()) toast("Nothing to redo")
  }, [store])

  const run = React.useCallback(
    (ops: Op | Op[] | null | undefined, options: RunOptions = {}): boolean => {
      if (!ops || (Array.isArray(ops) && ops.length === 0)) return false
      try {
        store.dispatch(ops, options)
      } catch (error) {
        toast.error(
          error instanceof OpError ? error.message : "That change didn't work"
        )
        return false
      }
      if (options.undoLabel)
        toast(options.undoLabel, {
          action: { label: "Undo", onAction: () => store.undo() },
        })
      return true
    },
    [store]
  )

  const replace = React.useCallback(
    (site: Site, undoLabel?: string) => {
      store.replace(site)
      if (undoLabel)
        toast(undoLabel, {
          action: { label: "Undo", onAction: () => store.undo() },
        })
    },
    [store]
  )

  return {
    site: state.site,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    saveState,
    discard,
    run,
    undo,
    redo,
    replace,
  }
}

export function useSite() {
  return useEditor().site
}

export type LoadState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; site: Site }

export function useLoadSite(siteId: string): LoadState {
  const [loaded, setLoaded] = React.useState<{
    siteId: string
    state: LoadState
  } | null>(null)
  React.useEffect(() => {
    let alive = true
    getRepository()
      .get(siteId)
      .then((site) => {
        if (alive)
          setLoaded({
            siteId,
            state: site ? { status: "ready", site } : { status: "missing" },
          })
      })
      .catch(() => {
        if (alive) setLoaded({ siteId, state: { status: "missing" } })
      })
    return () => {
      alive = false
    }
  }, [siteId])
  return loaded?.siteId === siteId ? loaded.state : { status: "loading" }
}
