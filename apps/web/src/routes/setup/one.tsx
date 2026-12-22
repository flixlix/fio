import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import type { Site } from "@workspace/core"

import { BackLabel } from "@/components/back-link"
import { BACK_LINK } from "@/components/list-row"
import { OneThingForm } from "@/components/setup/one-thing-form"
import { track } from "@/lib/analytics"
import { getRepository } from "@/lib/repository"

export const Route = createFileRoute("/setup/one")({
  ssr: false,
  head: () => ({ meta: [{ title: "Map one thing · fio" }] }),
  component: OneThing,
})

function OneThing() {
  const navigate = useNavigate()
  const save = async (site: Site) => {
    const saved = await getRepository().save(site)
    track("Site created", { from: "one thing" })
    const sw = saved.panels[0]?.switches.at(-1)
    await navigate({
      to: "/s/$siteId",
      params: { siteId: saved.id },
      search: { item: sw?.code ?? "", for: sw?.things[0]?.id ?? "" },
    })
  }
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col gap-8 px-4 py-8 sm:py-12">
      <div className="flex flex-col gap-2">
        <Link to="/setup" className={BACK_LINK}>
          <BackLabel>New home</BackLabel>
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">
          Map just one thing
        </h1>
      </div>
      <OneThingForm
        onSave={(site) => {
          void save(site)
        }}
      />
    </main>
  )
}
