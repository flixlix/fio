import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { DataCard } from "@/components/editor/data-card"
import { EditorSidebarShell } from "@/components/editor/editor-sidebar-shell"
import { editSearchSchema } from "@/components/editor/print-page"
import { SiteLoader } from "@/components/editor/site-loader"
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
  const { tab, panel = "" } = validSearch(Route.useSearch())
  if (tab !== "data") return <OnPanelPage siteId={siteId} panelId={panel} />
  return (
    <SiteLoader siteId={siteId}>
      <EditorSidebarShell siteId={siteId}>
        <DataCard />
      </EditorSidebarShell>
    </SiteLoader>
  )
}
