import { buildSiteIndex } from "@workspace/core"
import type { Site } from "@workspace/core"
import { Link, Outlet, createFileRoute } from "@tanstack/react-router"
import { useCallback, useMemo, useState } from "react"

import { SidebarInset, SidebarProvider } from "@workspace/ui/components/sidebar"

import { CommandPalette } from "@/components/command-palette"
import { DetailsDrawer, DetailsPane } from "@/components/details-surface"
import { BottomTabs, DesktopHeader, MobileHeader } from "@/components/site-nav"
import { SiteSidebar } from "@/components/site-sidebar/site-sidebar"
import { readSite } from "@/data/reader"
import { useMediaQuery } from "@/lib/hooks"
import { isShareToken, readSharedSite } from "@/lib/share-links"
import { SiteContext } from "@/lib/site-context"
import { usePaletteShortcuts, useSiteRefresh } from "@/lib/site-hooks"

type SiteSearch = { item?: string }

type Loaded = { site: Site | null; shared: boolean; failed: boolean }

async function loadSite(id: string): Promise<Loaded> {
  if (!isShareToken(id)) {
    return { site: await readSite(id), shared: false, failed: false }
  }
  try {
    return { site: await readSharedSite(id), shared: true, failed: false }
  } catch {
    return { site: null, shared: true, failed: true }
  }
}

export const Route = createFileRoute("/s/$siteId")({
  validateSearch: (search: Record<string, unknown>): SiteSearch => {
    const { item } = search
    return typeof item === "string" && item !== "" ? { item } : {}
  },
  ssr: false,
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

function notFoundText({ shared, failed }: Loaded) {
  if (failed) {
    return {
      title: "Couldn't open this site",
      body: "Check your connection and scan the code again.",
      link: "Open fio",
    }
  }
  if (shared) {
    return {
      title: "This link no longer works",
      body: "The owner revoked it or it expired. Ask them for a new label or link.",
      link: "Open fio",
    }
  }
  return {
    title: "Site not found",
    body: "This link doesn't match a site saved on this device.",
    link: "See your sites",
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
  shared,
}: {
  site: Site
  siteId: string
  shared: boolean
}) {
  const index = useMemo(() => buildSiteIndex(site), [site])
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => {
    setPaletteOpen(true)
  }, [])
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  const value = useMemo(
    () => ({ siteId, params: { siteId }, index, openPalette }),
    [siteId, index, openPalette]
  )
  useSiteRefresh(siteId)
  usePaletteShortcuts(setPaletteOpen)

  return (
    <SiteContext value={value}>
      <SidebarProvider>
        <SiteSidebar
          siteId={siteId}
          siteName={site.name}
          editable={!shared}
          editTab={null}
        />
        <SidebarInset>
          <MobileHeader />
          <DesktopHeader />
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_24rem]">
            <main className="min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-10">
              <Outlet />
            </main>
            <DetailsPane />
          </div>
        </SidebarInset>
      </SidebarProvider>
      <BottomTabs />
      {!isDesktop && <DetailsDrawer />}
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </SiteContext>
  )
}

function SiteLayout() {
  const loaded = Route.useLoaderData()
  const { siteId } = Route.useParams()
  if (!loaded.site) return <SiteNotFound loaded={loaded} />
  return <SiteShell site={loaded.site} siteId={siteId} shared={loaded.shared} />
}
