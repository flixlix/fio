import { createFileRoute } from "@tanstack/react-router"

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
  return <HomeSites sites={sites} />
}
