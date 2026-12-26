import type * as React from "react"
import {
  DrawerPage,
  DrawerPageProvider,
} from "@workspace/ui/components/drawer-page"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar"
import { Toaster } from "@workspace/ui/components/toast"

import { tabPages } from "@/components/editor/edit-page-tabs"
import type { Tab } from "@/components/editor/edit-page-tabs"
import { HistoryButtons, SaveIndicator } from "@/components/editor/editor-shell"
import { useUndoKeys } from "@/components/editor/use-undo-keys"
import { MenuButton } from "@/components/menu-button"
import { SiteSidebar } from "@/components/site-sidebar/site-sidebar"
import { useEditor } from "@/lib/editor"

const inset = <SidebarInset />

export function EditorSidebarShell({
  siteId,
  tab,
  children,
}: {
  siteId: string
  tab: Tab
  children: React.ReactNode
}) {
  const { site, undo, redo, saveState } = useEditor()
  const page = tabPages[tab]
  useUndoKeys(undo, redo)
  return (
    <Toaster>
      <SidebarProvider>
        <SiteSidebar
          siteId={siteId}
          siteName={site.name}
          editable
          editTab={tab}
        />
        <DrawerPageProvider>
          <DrawerPage render={inset}>
            <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/75 lg:h-16 lg:px-6">
              <SidebarTrigger className="-ml-2 max-lg:hidden" />
              <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                {site.name}
              </span>
              <SaveIndicator state={saveState} />
              <HistoryButtons />
              <MenuButton />
            </header>
            <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-4 pb-28 lg:px-8 lg:pt-10">
              <div className="mb-4 flex flex-col gap-1">
                <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
                  {page.title}
                </h1>
                <p className="text-muted-foreground">{page.description}</p>
              </div>
              {children}
            </main>
          </DrawerPage>
        </DrawerPageProvider>
      </SidebarProvider>
    </Toaster>
  )
}
