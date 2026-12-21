import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  ImportError,
  createId,
  createSeedSite,
  importSite,
  newSite,
} from "@workspace/core"
import type { Site } from "@workspace/core"
import { Field, FieldError } from "@workspace/ui/components/field"

import { StartActions } from "@/components/editor/setup-start-actions"
import { SetupBoard } from "@/components/setup/setup-board"
import { SetupFix } from "@/components/setup/setup-fix"
import { SetupHeader } from "@/components/setup/setup-header"
import { SetupSize } from "@/components/setup/setup-size"
import { useSetupDraft } from "@/components/setup/use-setup-draft"
import { track } from "@/lib/analytics"
import { getRepository } from "@/lib/repository"

export const Route = createFileRoute("/setup/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Set up · fio" }] }),
  component: SetupStart,
})

function useOpenSite() {
  const navigate = useNavigate()
  return React.useCallback(
    async (site: Site, to: "setup" | "edit") => {
      const saved = await getRepository().save(site)
      const params = { siteId: saved.id }
      await (to === "setup"
        ? navigate({ to: "/setup/$siteId", params })
        : navigate({ to: "/edit/$siteId", params }))
    },
    [navigate]
  )
}

function useImport(open: ReturnType<typeof useOpenSite>) {
  const [error, setError] = React.useState("")
  const importFile = React.useCallback(
    async (file: File) => {
      try {
        const site = importSite(await file.text())
        await open({ ...site, id: createId("site") }, "edit")
        track("Site created", { from: "file" })
      } catch (error_) {
        setError(
          error_ instanceof ImportError
            ? error_.message
            : "Couldn't read that file."
        )
      }
    },
    [open]
  )
  return { error, importFile }
}

function SetupStart() {
  const setup = useSetupDraft()
  const open = useOpenSite()
  const { error, importFile } = useImport(open)
  const { draft } = setup

  const finish = () => {
    const site = newSite(draft.name, { panel: false, cabinet: false })
    void open({ ...site, panels: [draft.panel] }, "setup")
    track("Site created", { from: "setup" })
  }

  return (
    <div className="flex min-h-svh flex-col bg-muted/30">
      <SetupHeader
        siteName={draft.name}
        current={draft.step === "size" ? 0 : 1}
      />
      <main className="mx-auto flex w-full max-w-7xl flex-wrap gap-8 px-4 py-8 sm:px-10 sm:py-12">
        <div className="flex w-full flex-col gap-6 lg:max-w-xs">
          {draft.step === "size" ? (
            <SetupSize setup={setup}>
              <StartActions
                onImport={(file) => {
                  void importFile(file)
                }}
                onExample={() => {
                  void open(
                    { ...createSeedSite(), id: createId("site") },
                    "edit"
                  )
                  track("Site created", { from: "example" })
                }}
              />
              {error !== "" && (
                <Field data-invalid>
                  <FieldError>{error}</FieldError>
                </Field>
              )}
            </SetupSize>
          ) : (
            <SetupFix setup={setup} onFinish={finish} />
          )}
        </div>
        <div className="min-w-0 flex-[999_1_32rem]">
          <SetupBoard setup={setup} editable={draft.step === "fix"} />
        </div>
      </main>
    </div>
  )
}
