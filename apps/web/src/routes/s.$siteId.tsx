import {
  Outlet,
  createFileRoute,
  notFound,
  useRouter,
} from "@tanstack/react-router"
import { useCallback, useEffect, useMemo, useState } from "react"

import { CommandPalette } from "@/components/command-palette"
import { DetailsDrawer, DetailsPane } from "@/components/details-surface"
import { BottomTabs, DesktopHeader, MobileHeader } from "@/components/site-nav"
import { readSite } from "@/data/reader"
import { buildIndex } from "@/data/site-index"
import { isEditableTarget, isMod, useMediaQuery } from "@/lib/hooks"
import { getRepository } from "@/lib/repository"
import { SiteContext } from "@/lib/site-context"

type SiteSearch = { item?: string }

export const Route = createFileRoute("/s/$siteId")({
  validateSearch: (search: Record<string, unknown>): SiteSearch => ({
    item:
      typeof search.item === "string" && search.item ? search.item : undefined,
  }),
  ssr: false,
  loader: async ({ params }) => {
    const site = await readSite(params.siteId)
    if (!site) throw notFound()
    return site
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.name} · fio` : "fio" }],
  }),
  component: SiteLayout,
})

function SiteLayout() {
  const data = Route.useLoaderData()
  const { siteId } = Route.useParams()
  const index = useMemo(() => buildIndex(data), [data])
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  const router = useRouter()
  const value = useMemo(
    () => ({ siteId, index, openPalette }),
    [siteId, index, openPalette]
  )

  useEffect(
    () =>
      getRepository().subscribe((event) => {
        const id = event.type === "saved" ? event.site.id : event.siteId
        if (id === siteId) void router.invalidate()
      }),
    [router, siteId]
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = isEditableTarget(event.target)
      if (isMod(event) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      } else if (event.key === "/" && !typing) {
        event.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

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
