import * as React from "react"
import { createSiteSyncer } from "@workspace/core"
import type { Site, SiteSyncer } from "@workspace/core"
import { toast } from "@workspace/ui/components/toast"

import type { SaveState } from "@/lib/editor-context"
import type { EditorStore } from "@/lib/editor-store"
import {
  getRepository,
  remoteRepository,
  repositoryMode,
} from "@/lib/repository"

const SAVE_DELAY_MS = 350

const overwriteMessages = {
  conflict: "This home changed on another device. Showing the latest version.",
  remote: "Updated with changes from another device.",
  restored: "Went back to the earlier version.",
} as const

function createEditorSyncer(store: EditorStore, base: Site): SiteSyncer {
  return createSiteSyncer({
    repository: getRepository,
    base,
    settled: () =>
      repositoryMode() !== "remote" || remoteRepository().pending() === 0,
    view: {
      current: () => store.getState().site,
      adopt: (site) => {
        store.adopt(site)
      },
      overwrite: (site, reason) => {
        store.replace(site)
        toast(overwriteMessages[reason], {
          action: { label: "Undo", onAction: () => store.undo() },
        })
      },
    },
  })
}

async function attempt(syncer: SiteSyncer): Promise<SaveState> {
  try {
    await syncer.sync()
    return "saved"
  } catch {
    return "error"
  }
}

function useRemoteUpdates(syncer: SiteSyncer) {
  React.useEffect(
    () =>
      getRepository().subscribe((event) => {
        if (event.type === "saved") {
          syncer.receive(
            event.site,
            event.restored === true ? "restored" : "remote"
          )
        }
      }),
    [syncer]
  )
  React.useEffect(() => {
    if (repositoryMode() !== "remote") return () => false
    return remoteRepository().onConflict((conflict) => {
      syncer.reject(conflict)
    })
  }, [syncer])
}

function useFlushOnLeave(
  store: EditorStore,
  syncer: SiteSyncer,
  discarded: React.RefObject<boolean>
) {
  React.useEffect(() => {
    const flush = () => {
      if (store.getState().version > 0 && !discarded.current) {
        void syncer.sync()
      }
    }
    globalThis.addEventListener("pagehide", flush)
    return () => {
      globalThis.removeEventListener("pagehide", flush)
      flush()
    }
  }, [store, syncer, discarded])
}

export function useEditorAutosave(
  store: EditorStore,
  base: Site,
  discarded: React.RefObject<boolean>
): SaveState {
  const syncer = React.useMemo(
    () => createEditorSyncer(store, base),
    [store, base]
  )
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
    const { version } = state
    const save = async () => {
      if (version === 0 || discarded.current) return
      setSaved({ version, result: await attempt(syncer) })
    }
    const handle = globalThis.setTimeout(() => {
      void save()
    }, SAVE_DELAY_MS)
    return () => {
      globalThis.clearTimeout(handle)
    }
  }, [state, syncer, discarded])

  useRemoteUpdates(syncer)
  useFlushOnLeave(store, syncer, discarded)

  return state.version > saved.version ? "saving" : saved.result
}
