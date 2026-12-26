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
    <main className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <h1 className="sr-only">fio</h1>
      <HomeIntro />
      <HomeSites sites={sites} />
    </main>
  )
}
