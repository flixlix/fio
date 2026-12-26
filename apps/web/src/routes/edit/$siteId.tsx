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

const validSearch = lenientSearch(editSearchSchema)

export const Route = createFileRoute("/edit/$siteId")({
  ssr: false,
  validateSearch: validSearch,
  head: () => ({ meta: [{ title: "Edit · fio" }] }),
  component: EditRoute,
})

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
  const search = validSearch(Route.useSearch())
  const tab: Tab = search.tab ?? "missing"
  const { setSearch, fix } = useEditNavigation()

  return (
    <EditorSidebarShell siteId={siteId} tab={tab}>
      <TabPane tab={tab} search={search} setSearch={setSearch} onFix={fix} />
    </EditorSidebarShell>
  )
}
