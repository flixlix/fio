import * as React from "react"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import {
  createId,
  createSeedSite,
  ImportError,
  importSite,
  newSite,
  type Site,
  type SiteSummary,
} from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Separator } from "@workspace/ui/components/separator"
import {
  RiArrowRightLine,
  RiFlashlightLine,
  RiHome4Line,
  RiUpload2Line,
} from "@remixicon/react"

import { getRepository } from "@/lib/repository"

export const Route = createFileRoute("/setup/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Set up · fio" }] }),
  component: SetupStart,
})

function SetupStart() {
  const navigate = useNavigate()
  const [name, setName] = React.useState("")
  const [sites, setSites] = React.useState<SiteSummary[]>([])
  const [error, setError] = React.useState<string | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    void getRepository().list().then(setSites)
  }, [])

  const open = async (site: Site, to: "setup" | "edit") => {
    const saved = await getRepository().save(site)
    if (to === "setup")
      await navigate({
        to: "/setup/$siteId",
        params: { siteId: saved.id },
        search: { step: "site" },
      })
    else await navigate({ to: "/edit/$siteId", params: { siteId: saved.id } })
  }

  const importFile = async (file: File) => {
    try {
      const site = importSite(await file.text())
      await open({ ...site, id: createId("site") }, "setup")
    } catch (e) {
      setError(
        e instanceof ImportError ? e.message : "Couldn't read that file."
      )
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-2">
        <Link
          to="/"
          className="font-heading text-base font-semibold tracking-tight"
        >
          fio
        </Link>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Map your panel and network cabinet
        </h1>
        <p className="text-muted-foreground">
          Stand in front of the panel with your phone. In a few minutes you'll
          know which breaker feeds what and where every port leads.
        </p>
      </div>

      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void open(newSite(name || "My home"), "setup")
          }}
          className="flex flex-col gap-(--card-spacing)"
        >
          <CardHeader>
            <CardTitle>Start a new map</CardTitle>
            <CardDescription>
              Everything stays on this device until a sync is added.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="new-site-name">
                  What do you call this place?
                </FieldLabel>
                <Input
                  id="new-site-name"
                  className="h-10"
                  placeholder="e.g. Lindenweg 12, or Home"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
            </FieldGroup>
          </CardContent>
          <CardFooter>
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              Start setup
              <RiArrowRightLine data-icon="inline-end" />
            </Button>
          </CardFooter>
        </form>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          variant="outline"
          size="lg"
          onClick={() => fileRef.current?.click()}
        >
          <RiUpload2Line data-icon="inline-start" />
          Import a backup
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() =>
            void open({ ...createSeedSite(), id: createId("site") }, "edit")
          }
        >
          <RiFlashlightLine data-icon="inline-start" />
          Try with example data
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Choose a fio JSON file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ""
            if (file) void importFile(file)
          }}
        />
      </div>
      {error && (
        <Field data-invalid>
          <FieldError>{error}</FieldError>
        </Field>
      )}

      {sites.length > 0 && (
        <>
          <Separator />
          <section className="flex flex-col gap-2" aria-labelledby="your-sites">
            <h2
              id="your-sites"
              className="text-sm font-medium text-muted-foreground"
            >
              On this device
            </h2>
            <ul className="flex flex-col divide-y rounded-2xl border">
              {sites.map((s) => (
                <li key={s.id} className="flex items-center gap-3 p-3">
                  <RiHome4Line
                    aria-hidden
                    className="size-4 text-muted-foreground"
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {s.name}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    render={
                      <Link
                        to="/setup/$siteId"
                        params={{ siteId: s.id }}
                        search={{ step: "site" }}
                      />
                    }
                  >
                    Setup
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    render={
                      <Link to="/edit/$siteId" params={{ siteId: s.id }} />
                    }
                  >
                    Edit
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  )
}
