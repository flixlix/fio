import * as React from "react"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  ImportError,
  createId,
  createSeedSite,
  importSite,
  newSite,
} from "@workspace/core"
import type { Site, SiteSummary } from "@workspace/core"
import { Field, FieldError } from "@workspace/ui/components/field"

import { NewSiteCard } from "@/components/editor/setup-start-new-site"
import { StartActions } from "@/components/editor/setup-start-actions"
import { SiteList } from "@/components/editor/setup-start-sites"
import { getRepository } from "@/lib/repository"

export const Route = createFileRoute("/setup/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Set up · fio" }] }),
  component: SetupStart,
})

function useSiteList() {
  const [sites, setSites] = React.useState<SiteSummary[]>([])
  React.useEffect(() => {
    const load = async () => {
      setSites(await getRepository().list())
    }
    void load()
  }, [])
  return sites
}

function SetupIntro() {
  return (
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
        Stand in front of the panel with your phone. In a few minutes
        you&apos;ll know which breaker feeds what and where every port leads.
      </p>
    </div>
  )
}

function SetupStart() {
  const navigate = useNavigate()
  const sites = useSiteList()
  const [importError, setImportError] = React.useState("")

  const open = async (site: Site, to: "setup" | "edit") => {
    const saved = await getRepository().save(site)
    await (to === "setup"
      ? navigate({
          to: "/setup/$siteId",
          params: { siteId: saved.id },
          search: { step: "site" },
        })
      : navigate({ to: "/edit/$siteId", params: { siteId: saved.id } }))
  }

  const importFile = async (file: File) => {
    try {
      const site = importSite(await file.text())
      await open({ ...site, id: createId("site") }, "setup")
    } catch (error) {
      setImportError(
        error instanceof ImportError
          ? error.message
          : "Couldn't read that file."
      )
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-6 px-4 py-10">
      <SetupIntro />
      <NewSiteCard
        onStart={(name) => {
          void open(newSite(name || "My home"), "setup")
        }}
      />
      <StartActions
        onImport={(file) => {
          void importFile(file)
        }}
        onExample={() => {
          void open({ ...createSeedSite(), id: createId("site") }, "edit")
        }}
      />
      {importError !== "" && (
        <Field data-invalid>
          <FieldError>{importError}</FieldError>
        </Field>
      )}
      <SiteList sites={sites} />
    </main>
  )
}
