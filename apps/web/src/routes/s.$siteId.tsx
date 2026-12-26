import { EXAMPLE_HOME_ID, buildSiteIndex, isShareToken } from "@workspace/core"
import type { Site } from "@workspace/core"
import { Link, Outlet, createFileRoute } from "@tanstack/react-router"
import { Fragment, useCallback, useMemo, useState } from "react"

import { SidebarInset } from "@workspace/ui/components/sidebar"
import { Toaster } from "@workspace/ui/components/toast"

import { CommandPalette } from "@/components/command-palette"
import { DetailsDrawer, DetailsPane } from "@/components/details-surface"
import { RoomySidebar } from "@/components/roomy-sidebar"
import { BottomTabs, DesktopHeader, MobileHeader } from "@/components/site-nav"
import { SiteSidebar } from "@/components/site-sidebar/site-sidebar"
import { readExample, readSite } from "@/data/reader"
import { useEditor } from "@/lib/editor"
import { EditorProvider } from "@/lib/editor-provider"
import { useMediaQuery } from "@/lib/hooks"
import { PanelFeedsProvider } from "@/components/panel-page/panel-feeds-provider"
import { PanelPeekProvider } from "@/components/panel-page/panel-peek-provider"
import { readSharedSite } from "@/lib/share-links"
import { SiteContext } from "@/lib/site-context"
import { usePaletteShortcuts } from "@/lib/site-hooks"

type SiteSearch = { item?: string; for?: string }

type Loaded = {
  site: Site | null
  readOnly: boolean
  failed: boolean
}

async function loadSite(id: string): Promise<Loaded> {
  if (id === EXAMPLE_HOME_ID) {
    const { site, saved } = await readExample()
    return { site, readOnly: !saved, failed: false }
  }
  if (!isShareToken(id)) {
    return { site: await readSite(id), readOnly: false, failed: false }
  }
  try {
    return { site: await readSharedSite(id), readOnly: true, failed: false }
  } catch {
    return { site: null, readOnly: true, failed: true }
  }
}

export const Route = createFileRoute("/s/$siteId")({
  validateSearch: (search: Record<string, unknown>): SiteSearch => {
    const { item, for: things } = search
    if (typeof item !== "string" || item === "") return {}
    return typeof things === "string" && things !== ""
      ? { item, for: things }
      : { item }
  },
  ssr: false,
  staleTime: Infinity,
  gcTime: 0,
  loader: async ({ params }) => {
    const loaded = await loadSite(params.siteId)
    return loaded
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.site ? `${loaderData.site.name} · fio` : "fio",
      },
    ],
  }),
  component: SiteLayout,
})

function notFoundText({ readOnly, failed }: Loaded) {
  if (failed) {
    return {
      title: "Couldn't open this home",
      body: "Check your connection and scan the code again.",
      link: "Open fio",
    }
  }
  if (readOnly) {
    return {
      title: "This link no longer works",
      body: "The owner revoked it or it expired. Ask them for a new label or link.",
      link: "Open fio",
    }
  }
  return {
    title: "Home not found",
    body: "This link doesn't match a home saved on this device.",
    link: "See your homes",
  }
}

function SiteNotFound({ loaded }: { loaded: Loaded }) {
  const { title, body, link } = notFoundText(loaded)
  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col gap-3 px-4 pt-16">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{body}</p>
      <Link
        to="/"
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {link}
      </Link>
    </main>
  )
}

function SiteShell({
  site,
  siteId,
  canEdit,
}: {
  site: Site
  siteId: string
  canEdit: boolean
}) {
  const index = useMemo(() => buildSiteIndex(site), [site])
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => {
    setPaletteOpen(true)
  }, [])
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  const value = useMemo(
    () => ({ siteId, params: { siteId }, index, canEdit, openPalette }),
    [siteId, index, canEdit, openPalette]
  )
  usePaletteShortcuts(setPaletteOpen)
  const Feeds = canEdit ? PanelFeedsProvider : Fragment

  return (
    <SiteContext value={value}>
      <PanelPeekProvider>
        <Feeds>
          <RoomySidebar>
            <SiteSidebar
              siteId={siteId}
              siteName={site.name}
              editable={canEdit}
              editTab={null}
            />
            <SidebarInset data-drawer-page>
              <MobileHeader />
              <DesktopHeader />
              <div className="lg:flex">
                <main className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-10">
                  <Outlet />
                </main>
                {isDesktop && <DetailsPane />}
              </div>
            </SidebarInset>
          </RoomySidebar>
          <BottomTabs />
          {!isDesktop && <DetailsDrawer />}
          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        </Feeds>
      </PanelPeekProvider>
    </SiteContext>
  )
}

function OwnSite({ siteId }: { siteId: string }) {
  const { site } = useEditor()
  return <SiteShell site={site} siteId={siteId} canEdit />
}

function SiteLayout() {
  const loaded = Route.useLoaderData()
  const { siteId } = Route.useParams()
  if (!loaded.site) return <SiteNotFound loaded={loaded} />
  if (loaded.readOnly) {
    return <SiteShell site={loaded.site} siteId={siteId} canEdit={false} />
  }
  return (
    <Toaster>
      <EditorProvider key={siteId} site={loaded.site}>
        <OwnSite siteId={siteId} />
      </EditorProvider>
    </Toaster>
  )
}
