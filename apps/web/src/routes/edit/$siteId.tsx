import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { TabPane } from "@/components/editor/edit-page-panes"
import { editSearchSchema } from "@/components/editor/edit-page-tabs"
import type { EditSearch, Tab } from "@/components/editor/edit-page-tabs"
import { issueSearch } from "@/components/editor/editor-search"
import { EditorSidebarShell } from "@/components/editor/editor-sidebar-shell"
import type { IssueTarget } from "@/components/editor/review"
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
  feeds: "",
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
  return { setSearch, fix }
}

function Editor({ siteId }: { siteId: string }) {
  const search = Route.useSearch()
  const tab: Tab = search.tab ?? "describe"
  const { setSearch, fix } = useEditNavigation()

  return (
    <EditorSidebarShell siteId={siteId} tab={tab}>
      <div className={tabClasses[tab]}>
        <TabPane tab={tab} search={search} setSearch={setSearch} onFix={fix} />
      </div>
    </EditorSidebarShell>
  )
}
