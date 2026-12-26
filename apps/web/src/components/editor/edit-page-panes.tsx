import { DataCard } from "@/components/editor/data-card"
import type { EditSearch, Tab } from "@/components/editor/edit-page-tabs"
import { cabinetProps, portProps } from "@/components/editor/editor-search"
import { NetworkEditor } from "@/components/editor/network-editor"
import { Review } from "@/components/editor/review"
import type { IssueTarget } from "@/components/editor/review"
import { SiteEditor } from "@/components/editor/site-editor"
import type { SearchPatch } from "@/lib/search-params"

export type PaneProps = {
  tab: Tab
  search: EditSearch
  setSearch: (patch: SearchPatch<EditSearch>, replace?: boolean) => void
  onFix: (target: IssueTarget) => void
}

export function TabPane(props: PaneProps) {
  const { tab, search, setSearch, onFix } = props
  if (tab === "missing") return <Review onFix={onFix} />
  if (tab === "rooms") return <SiteEditor />
  if (tab === "data") return <DataCard />
  return (
    <NetworkEditor
      {...cabinetProps(search)}
      {...portProps(search)}
      onCabinetChange={(cabinet) => {
        setSearch({ cabinet })
      }}
    />
  )
}
