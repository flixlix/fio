import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { EditorShell, PageHeading } from "@/components/editor/editor-shell"
import { issueSearch } from "@/components/editor/editor-search"
import type { PanelSearch } from "@/components/editor/editor-search"
import type { IssueTarget } from "@/components/editor/review"
import { StepBody } from "@/components/editor/setup-wizard-body"
import { WizardFooter } from "@/components/editor/setup-wizard-footer"
import { StepNav } from "@/components/editor/setup-wizard-nav"
import {
  setupSearchSchema,
  stepInfo,
} from "@/components/editor/setup-wizard-steps"
import type { Step } from "@/components/editor/setup-wizard-steps"
import { SiteLinkButton } from "@/components/editor/site-link-button"
import { SiteLoader } from "@/components/editor/site-loader"
import { lenientSearch, patchSearch } from "@/lib/search-params"
import type { SearchPatch } from "@/lib/search-params"

export const Route = createFileRoute("/setup/$siteId")({
  ssr: false,
  validateSearch: lenientSearch(setupSearchSchema),
  head: () => ({ meta: [{ title: "Set up · fio" }] }),
  component: SetupRoute,
})

function SetupRoute() {
  const { siteId } = Route.useParams()
  return (
    <SiteLoader siteId={siteId}>
      <SetupWizard siteId={siteId} />
    </SiteLoader>
  )
}

function useWizardNavigation() {
  const navigate = useNavigate({ from: Route.fullPath })

  const setSearch = React.useCallback(
    (patch: SearchPatch<PanelSearch>) => {
      void navigate({
        search: (prev) => patchSearch(setupSearchSchema, prev, patch),
        replace: true,
      })
    },
    [navigate]
  )

  const goTo = React.useCallback(
    (next: Step, extra: SearchPatch<PanelSearch> = {}) => {
      void navigate({
        search: (prev) =>
          patchSearch(setupSearchSchema, prev, {
            module: null,
            ...extra,
            step: next,
          }),
      })
      globalThis.scrollTo({ top: 0 })
    },
    [navigate]
  )

  const fix = React.useCallback(
    (target: IssueTarget) => {
      goTo(target.step, issueSearch(target))
    },
    [goTo]
  )

  return { setSearch, goTo, fix }
}

function SetupWizard({ siteId }: { siteId: string }) {
  const search = Route.useSearch()
  const step: Step = search.step ?? "site"
  const info = stepInfo[step]
  const { setSearch, goTo, fix } = useWizardNavigation()
  const onGo = React.useCallback(
    (next: Step) => {
      goTo(next)
    },
    [goTo]
  )

  const actions = React.useMemo(
    () => (
      <SiteLinkButton
        siteId={siteId}
        target="edit"
        variant="outline"
        size="sm"
        className="hidden sm:inline-flex"
      >
        Open editor
      </SiteLinkButton>
    ),
    [siteId]
  )
  const nav = React.useMemo(
    () => <StepNav step={step} onGo={onGo} />,
    [step, onGo]
  )
  const footer = React.useMemo(
    () => <WizardFooter siteId={siteId} step={step} onGo={onGo} />,
    [siteId, step, onGo]
  )

  return (
    <EditorShell actions={actions} nav={nav} footer={footer}>
      <PageHeading title={info.title} description={info.description} />
      <StepBody
        step={step}
        search={search}
        setSearch={setSearch}
        goTo={goTo}
        onFix={fix}
      />
    </EditorShell>
  )
}
