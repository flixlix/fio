import { RiArrowRightSLine, RiPencilLine } from "@remixicon/react"
import { Link, createFileRoute } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { listSites } from "@/data/reader"

export const Route = createFileRoute("/")({
  ssr: false,
  loader: () => listSites(),
  component: Home,
})

function Home() {
  const sites = Route.useLoaderData()
  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col gap-8 px-4 pt-[max(3rem,env(safe-area-inset-top))] pb-10">
      <div className="flex flex-col gap-2">
        <p className="font-semibold tracking-tight">fio</p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance">
          Your panel and network cabinet, one scan away
        </h1>
        <p className="text-muted-foreground">
          Scan the QR code on the cabinet to open its page, or pick a site.
        </p>
      </div>
      <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border">
        {sites.map((s) => (
          <li key={s.id}>
            <Link
              to="/s/$siteId"
              params={{ siteId: s.id }}
              className="flex min-h-16 items-center gap-3 px-4 outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <span className="flex-1 font-medium">{s.name}</span>
              <RiArrowRightSLine className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        size="lg"
        className="h-11 self-start"
        render={<Link to="/setup" />}
      >
        <RiPencilLine data-icon="inline-start" />
        Set up a new site
      </Button>
    </main>
  )
}
