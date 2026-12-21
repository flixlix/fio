import { createFileRoute } from "@tanstack/react-router"

import { HomeIntro } from "@/components/home-intro"
import { HomeSites } from "@/components/home-sites"
import { loadHomeSites } from "@/data/home-sites"
import { listSites } from "@/data/reader"

export const Route = createFileRoute("/")({
  ssr: false,
  loader: async () => {
    const list = await listSites()
    const sites = await loadHomeSites(list)
    return sites
  },
  component: Home,
})

function Home() {
  const sites = Route.useLoaderData()
  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr] lg:grid-cols-[1.1fr_1fr] lg:grid-rows-none">
      <HomeIntro />
      <HomeSites sites={sites} />
    </main>
  )
}
