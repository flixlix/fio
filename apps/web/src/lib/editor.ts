import * as React from "react"
import { OpError } from "@workspace/core"
import type { Op, Site } from "@workspace/core"
import { toast } from "@workspace/ui/components/toast"

import { EditorContext } from "@/lib/editor-context"
import type { DispatchOptions, EditorStore } from "@/lib/editor-store"
import { getRepository } from "@/lib/repository"

export type { SaveState } from "@/lib/editor-context"

export type RunOptions = {
  undoLabel?: string
} & DispatchOptions

type OpInput = Op | Op[] | null | undefined

function offerUndo(store: EditorStore, label = "") {
  if (label === "") return
  toast(label, {
    action: { label: "Undo", onAction: () => store.undo() },
  })
}

function runOps(store: EditorStore, ops: OpInput, options: RunOptions) {
  const list = ops ?? []
  if (Array.isArray(list) && list.length === 0) return false
  try {
    store.dispatch(list, options)
  } catch (error) {
    toast.error(
      error instanceof OpError ? error.message : "That change didn't work"
    )
    return false
  }
  offerUndo(store, options.undoLabel)
  return true
}

function useEditorContext() {
  const ctx = React.use(EditorContext)
  if (!ctx) throw new Error("useEditor must be used inside EditorProvider")
  return ctx
}

export function useEditor() {
  const { store, saveState, discard } = useEditorContext()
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
    (ops: OpInput, options: RunOptions = {}): boolean =>
      runOps(store, ops, options),
    [store]
  )

  const replace = React.useCallback(
    (site: Site, undoLabel?: string) => {
      store.replace(site)
      offerUndo(store, undoLabel)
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

async function loadState(siteId: string): Promise<LoadState> {
  try {
    const site = await getRepository().get(siteId)
    return site ? { status: "ready", site } : { status: "missing" }
  } catch {
    return { status: "missing" }
  }
}

export function useLoadSite(siteId: string): LoadState {
  const [loaded, setLoaded] = React.useState<{
    siteId: string
    state: LoadState
  } | null>(null)
  React.useEffect(() => {
    let alive = true
    const load = async () => {
      const state = await loadState(siteId)
      if (alive) setLoaded({ siteId, state })
    }
    void load()
    return () => {
      alive = false
    }
  }, [siteId])
  return loaded?.siteId === siteId ? loaded.state : { status: "loading" }
}
