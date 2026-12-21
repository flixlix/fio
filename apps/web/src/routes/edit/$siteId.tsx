import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

import { TabPane } from "@/components/editor/edit-page-panes"
import {
  editSearchSchema,
  tabLabels,
  tabs,
} from "@/components/editor/edit-page-tabs"
import type { EditSearch, Tab } from "@/components/editor/edit-page-tabs"
import { issueSearch } from "@/components/editor/editor-search"
import { EditorShell } from "@/components/editor/editor-shell"
import type { IssueTarget } from "@/components/editor/review"
import { SiteLinkButton } from "@/components/editor/site-link-button"
import { SiteLoader } from "@/components/editor/site-loader"
import { lenientSearch, patchSearch } from "@/lib/search-params"
import type { SearchPatch } from "@/lib/search-params"

export const Route = createFileRoute("/edit/$siteId")({
  ssr: false,
  validateSearch: lenientSearch(editSearchSchema),
  head: () => ({ meta: [{ title: "Edit · fio" }] }),
  component: EditRoute,
})

const tabClasses: Record<Tab, string> = {
  describe: "flex flex-col gap-8",
  rooms: "",
  panel: "",
  rcd: "",
  breakers: "",
  network: "",
  data: "",
}

function EditRoute() {
  const { siteId } = Route.useParams()
  return (
    <SiteLoader siteId={siteId}>
      <Editor siteId={siteId} />
    </SiteLoader>
  )
}

function useEditNavigation() {
  const navigate = useNavigate({ from: Route.fullPath })
  const setSearch = React.useCallback(
    (patch: SearchPatch<EditSearch>, replace = true) => {
      void navigate({
        search: (prev) => patchSearch(editSearchSchema, prev, patch),
        replace,
      })
    },
    [navigate]
  )
  const fix = React.useCallback(
    (target: IssueTarget) => {
      setSearch({ tab: target.step, ...issueSearch(target) }, false)
      globalThis.scrollTo({ top: 0 })
    },
    [setSearch]
  )
  const selectTab = React.useCallback(
    (value: unknown) => {
      const next = tabs.find((t) => t === value) ?? null
      if (next !== null) setSearch({ tab: next, switch: null }, false)
    },
    [setSearch]
  )
  return { setSearch, fix, selectTab }
}

function Editor({ siteId }: { siteId: string }) {
  const search = Route.useSearch()
  const tab: Tab = search.tab ?? "describe"
  const { setSearch, fix, selectTab } = useEditNavigation()
  const actions = React.useMemo(
    () => (
      <SiteLinkButton
        siteId={siteId}
        target="setup"
        variant="outline"
        size="sm"
        className="hidden sm:inline-flex"
      >
        Setup guide
      </SiteLinkButton>
    ),
    [siteId]
  )

  return (
    <EditorShell actions={actions}>
      <Tabs value={tab} onValueChange={selectTab} className="gap-5">
        <div className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4">
          <TabsList aria-label="Edit sections">
            {tabs.map((t) => (
              <TabsTrigger key={t} value={t} className="px-3">
                {tabLabels[t]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {tabs.map((t) => (
          <TabsContent key={t} value={t} className={tabClasses[t]}>
            {tab === t && (
              <TabPane
                tab={t}
                search={search}
                setSearch={setSearch}
                onFix={fix}
              />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </EditorShell>
  )
}
