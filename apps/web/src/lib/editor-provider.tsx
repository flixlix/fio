import * as React from "react"
import type { Site } from "@workspace/core"

import { EditorContext } from "@/lib/editor-context"
import type { SaveState } from "@/lib/editor-context"
import { createEditorStore } from "@/lib/editor-store"
import type { EditorStore } from "@/lib/editor-store"
import { getRepository, rememberSite } from "@/lib/repository"

const SAVE_DELAY_MS = 350

async function persist(site: Site): Promise<SaveState> {
  try {
    await getRepository().save(site)
    return "saved"
  } catch {
    return "error"
  }
}

function useAutosave(
  store: EditorStore,
  discarded: React.RefObject<boolean>
): SaveState {
  const [saved, setSaved] = React.useState<{
    version: number
    result: SaveState
  }>({ version: 0, result: "saved" })
  const state = React.useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getState
  )

  React.useEffect(() => {
    const { version, site } = state
    const save = async () => {
      if (version === 0 || discarded.current) return
      setSaved({ version, result: await persist(site) })
    }
    const handle = globalThis.setTimeout(() => {
      void save()
    }, SAVE_DELAY_MS)
    return () => {
      globalThis.clearTimeout(handle)
    }
  }, [state, discarded])

  React.useEffect(() => {
    const flush = () => {
      if (store.getState().version > 0 && !discarded.current) {
        void getRepository().save(store.getState().site)
      }
    }
    globalThis.addEventListener("pagehide", flush)
    return () => {
      globalThis.removeEventListener("pagehide", flush)
      flush()
    }
  }, [store, discarded])

  return state.version > saved.version ? "saving" : saved.result
}

export function EditorProvider({
  site,
  children,
}: {
  site: Site
  children: React.ReactNode
}) {
  const store = React.useMemo(() => createEditorStore(site), [site])
  const discarded = React.useRef(false)
  const saveState = useAutosave(store, discarded)

  React.useEffect(() => {
    rememberSite(site.id)
  }, [site.id])

  const discard = React.useCallback(() => {
    discarded.current = true
  }, [])
  const value = React.useMemo(
    () => ({ store, saveState, discard }),
    [store, saveState, discard]
  )
  return <EditorContext value={value}>{children}</EditorContext>
}
