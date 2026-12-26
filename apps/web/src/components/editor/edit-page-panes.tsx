import { BreakerEditor } from "@/components/editor/breaker-editor"
import { DataCard } from "@/components/editor/data-card"
import type { EditSearch, Tab } from "@/components/editor/edit-page-tabs"
import {
  cabinetProps,
  panelProps,
  portProps,
  switchProps,
} from "@/components/editor/editor-search"
import { NetworkEditor } from "@/components/editor/network-editor"
import { PanelEditor } from "@/components/editor/panel-editor"
import { RcdEditor } from "@/components/editor/rcd-editor"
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

function PanelPane({ tab, search, setSearch }: PaneProps) {
  const onPanelChange = (panel: string) => {
    setSearch({ panel })
  }
  if (tab === "panel") {
    return (
      <PanelEditor
        {...panelProps(search)}
        onPanelChange={onPanelChange}
        onEditBreaker={(sw) => {
          setSearch({ tab: "breakers", switch: sw }, false)
        }}
      />
    )
  }
  if (tab === "rcd") {
    return <RcdEditor {...panelProps(search)} onPanelChange={onPanelChange} />
  }
  return (
    <BreakerEditor
      {...panelProps(search)}
      {...switchProps(search)}
      onPanelChange={(panel) => {
        setSearch({ panel, switch: null })
      }}
      onSwitchChange={(sw) => {
        setSearch({ switch: sw })
      }}
    />
  )
}

export function TabPane(props: PaneProps) {
  const { tab, search, setSearch, onFix } = props
  if (tab === "missing") return <Review onFix={onFix} />
  if (tab === "rooms") return <SiteEditor />
  if (tab === "data") return <DataCard />
  if (tab === "network") {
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
  return <PanelPane {...props} />
}
