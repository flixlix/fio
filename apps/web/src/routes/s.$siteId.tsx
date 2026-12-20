import { buildSiteIndex } from "@workspace/core"
import type { Site } from "@workspace/core"
import { Link, Outlet, createFileRoute } from "@tanstack/react-router"
import { useCallback, useMemo, useState } from "react"

import { CommandPalette } from "@/components/command-palette"
import { DetailsDrawer, DetailsPane } from "@/components/details-surface"
import { BottomTabs, DesktopHeader, MobileHeader } from "@/components/site-nav"
import { readSite } from "@/data/reader"
import { useMediaQuery } from "@/lib/hooks"
import { SiteContext } from "@/lib/site-context"
import { usePaletteShortcuts, useSiteRefresh } from "@/lib/site-hooks"

type SiteSearch = { item?: string }

export const Route = createFileRoute("/s/$siteId")({
  validateSearch: (search: Record<string, unknown>): SiteSearch => {
    const { item } = search
    return typeof item === "string" && item !== "" ? { item } : {}
  },
  ssr: false,
  loader: async ({ params }) => {
    const site = await readSite(params.siteId)
    return site
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.name} · fio` : "fio" }],
  }),
  component: SiteLayout,
})

function SiteNotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col gap-3 px-4 pt-16">
      <h1 className="text-2xl font-semibold tracking-tight">Site not found</h1>
      <p className="text-muted-foreground">
        This link doesn&apos;t match a site saved on this device.
      </p>
      <Link
        to="/"
        className="font-medium text-primary-text underline-offset-4 hover:underline"
      >
        See your sites
      </Link>
    </main>
  )
}

function SiteShell({ site, siteId }: { site: Site; siteId: string }) {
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
      <div className="min-h-svh">
        <MobileHeader />
        <DesktopHeader />
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_26rem]">
          <main className="min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-10">
            <Outlet />
          </main>
          <DetailsPane />
        </div>
      </div>
      <BottomTabs />
      {!isDesktop && <DetailsDrawer />}
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </SiteContext>
  )
}

function SiteLayout() {
  const site = Route.useLoaderData()
  const { siteId } = Route.useParams()
  if (!site) return <SiteNotFound />
  return <SiteShell site={site} siteId={siteId} />
}
