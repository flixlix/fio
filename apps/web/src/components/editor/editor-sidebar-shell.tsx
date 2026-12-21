import type * as React from "react"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar"
import { Toaster } from "@workspace/ui/components/toast"

import { tabLabels } from "@/components/editor/edit-page-tabs"
import type { Tab } from "@/components/editor/edit-page-tabs"
import { HistoryButtons, SaveIndicator } from "@/components/editor/editor-shell"
import { EditorSidebar } from "@/components/editor/editor-sidebar"
import { useUndoKeys } from "@/components/editor/use-undo-keys"
import { useEditor } from "@/lib/editor"

export function EditorSidebarShell({
  siteId,
  tab,
  children,
}: {
  siteId: string
  tab: Tab
  children: React.ReactNode
}) {
  const { undo, redo, saveState } = useEditor()
  useUndoKeys(undo, redo)
  return (
    <Toaster>
      <SidebarProvider>
        <EditorSidebar siteId={siteId} current={tab} />
        <SidebarInset>
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/75">
            <SidebarTrigger className="-ml-2" />
            <h1 className="min-w-0 flex-1 truncate font-heading text-base font-semibold tracking-tight">
              {tabLabels[tab]}
            </h1>
            <SaveIndicator state={saveState} />
            <HistoryButtons />
          </header>
          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-5 pb-28">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </Toaster>
  )
}
