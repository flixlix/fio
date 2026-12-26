import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { buildSiteIndex } from "@workspace/core"

import { TabPane } from "@/components/editor/edit-page-panes"
import { editSearchSchema } from "@/components/editor/edit-page-tabs"
import type { Tab } from "@/components/editor/edit-page-tabs"
import { EditorSidebarShell } from "@/components/editor/editor-sidebar-shell"
import type { IssueTarget } from "@/components/editor/review"
import { SiteLoader } from "@/components/editor/site-loader"
import { useEditor } from "@/lib/editor"
import { lenientSearch } from "@/lib/search-params"

const validSearch = lenientSearch(editSearchSchema)

export const Route = createFileRoute("/edit/$siteId")({
  ssr: false,
  validateSearch: validSearch,
  head: () => ({ meta: [{ title: "Edit · fio" }] }),
  component: EditRoute,
})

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
  const { tab = "missing", panel = "" } = validSearch(Route.useSearch())
  if (tab === "panel") return <OnPanelPage siteId={siteId} panelId={panel} />
  return (
    <SiteLoader siteId={siteId}>
      <Editor siteId={siteId} tab={tab} />
    </SiteLoader>
  )
}

function useFix() {
  const { site } = useEditor()
  const navigate = useNavigate()
  return React.useCallback(
    ({ panelId = "", switchId = "" }: IssueTarget) => {
      const { switches } = buildSiteIndex(site)
      const key = switches.find((sw) => sw.id === switchId)?.key ?? ""
      void navigate({
        to: "/s/$siteId/panel",
        params: { siteId: site.id },
        search: {
          edit: true,
          ...(panelId !== "" && { box: panelId }),
          ...(key !== "" && { item: key }),
        },
      })
    },
    [navigate, site]
  )
}

function Editor({ siteId, tab }: { siteId: string; tab: Tab }) {
  const fix = useFix()
  return (
    <EditorSidebarShell siteId={siteId} tab={tab}>
      <TabPane tab={tab} onFix={fix} />
    </EditorSidebarShell>
  )
}
