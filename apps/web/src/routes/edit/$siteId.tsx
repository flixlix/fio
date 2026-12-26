import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { buildSiteIndex } from "@workspace/core"

import { TabPane } from "@/components/editor/edit-page-panes"
import { editSearchSchema } from "@/components/editor/edit-page-tabs"
import type { EditSearch, Tab } from "@/components/editor/edit-page-tabs"
import { issueSearch } from "@/components/editor/editor-search"
import { EditorSidebarShell } from "@/components/editor/editor-sidebar-shell"
import type { IssueTarget } from "@/components/editor/review"
import { SiteLoader } from "@/components/editor/site-loader"
import { useEditor } from "@/lib/editor"
import { hasText, lenientSearch, patchSearch } from "@/lib/search-params"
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
  network: "",
  data: "",
}

function OnPanelPage({ siteId, panelId }: { siteId: string; panelId: string }) {
  const navigate = useNavigate()
  React.useEffect(() => {
    void navigate({
      to: "/s/$siteId/panel",
      params: { siteId },
      search: { edit: true, ...(panelId !== "" && { box: panelId }) },
      replace: true,
    })
  }, [navigate, siteId, panelId])
  return null
}

function EditRoute() {
  const { siteId } = Route.useParams()
  const { tab = "describe", panel = "" } = Route.useSearch()
  if (tab === "panel") return <OnPanelPage siteId={siteId} panelId={panel} />
  return (
    <SiteLoader siteId={siteId}>
      <Editor siteId={siteId} tab={tab} />
    </SiteLoader>
  )
}

function useEditNavigation() {
  const { site } = useEditor()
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
      if (target.step === "panel") {
        const { switches } = buildSiteIndex(site)
        const key = switches.find((sw) => sw.id === target.switchId)?.key ?? ""
        void navigate({
          to: "/s/$siteId/panel",
          params: { siteId: site.id },
          search: {
            edit: true,
            ...(hasText(target.panelId) && { box: target.panelId ?? "" }),
            ...(key !== "" && { item: key }),
          },
        })
        return
      }
      setSearch({ tab: target.step, ...issueSearch(target) }, false)
      globalThis.scrollTo({ top: 0 })
    },
    [setSearch, navigate, site]
  )
  return { setSearch, fix }
}

function Editor({ siteId, tab }: { siteId: string; tab: Tab }) {
  const search = Route.useSearch()
  const { setSearch, fix } = useEditNavigation()

  return (
    <EditorSidebarShell siteId={siteId} tab={tab}>
      <div className={tabClasses[tab]}>
        <TabPane tab={tab} search={search} setSearch={setSearch} onFix={fix} />
      </div>
    </EditorSidebarShell>
  )
}
