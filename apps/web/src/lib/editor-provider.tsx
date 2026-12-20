import * as React from "react"
import type { Site } from "@workspace/core"

import { EditorContext } from "@/lib/editor-context"
import { createEditorStore } from "@/lib/editor-store"
import { useEditorAutosave } from "@/lib/editor-sync"
import { rememberSite } from "@/lib/repository"

export function EditorProvider({
  site,
  children,
}: {
  site: Site
  children: React.ReactNode
}) {
  const store = React.useMemo(() => createEditorStore(site), [site])
  const discarded = React.useRef(false)
  const saveState = useEditorAutosave(store, site, discarded)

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
