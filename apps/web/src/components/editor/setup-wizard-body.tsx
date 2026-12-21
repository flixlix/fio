import { BreakerEditor } from "@/components/editor/breaker-editor"
import {
  cabinetProps,
  panelProps,
  switchProps,
} from "@/components/editor/editor-search"
import type { PanelSearch } from "@/components/editor/editor-search"
import { NetworkEditor } from "@/components/editor/network-editor"
import { PanelEditor } from "@/components/editor/panel-editor"
import { RcdEditor } from "@/components/editor/rcd-editor"
import { Review } from "@/components/editor/review"
import type { IssueTarget } from "@/components/editor/review"
import type { Step } from "@/components/editor/setup-wizard-steps"
import { SiteEditor } from "@/components/editor/site-editor"
import type { SearchPatch } from "@/lib/search-params"

export type StepBodyProps = {
  step: Step
  search: PanelSearch
  setSearch: (patch: SearchPatch<PanelSearch>) => void
  goTo: (step: Step, extra?: SearchPatch<PanelSearch>) => void
  onFix: (target: IssueTarget) => void
}

function PanelSteps({ step, search, setSearch, goTo }: StepBodyProps) {
  const onPanelChange = (panel: string) => {
    setSearch({ panel })
  }
  if (step === "panel") {
    return (
      <PanelEditor
        {...panelProps(search)}
        onPanelChange={onPanelChange}
        onEditBreaker={(sw) => {
          goTo("breakers", { switch: sw, panel: search.panel ?? null })
        }}
      />
    )
  }
  if (step === "rcd") {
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

export function StepBody(props: StepBodyProps) {
  const { step, search, setSearch, onFix } = props
  if (step === "site") return <SiteEditor />
  if (step === "review") return <Review onFix={onFix} />
  if (step === "network") {
    return (
      <NetworkEditor
        {...cabinetProps(search)}
        onCabinetChange={(cabinet) => {
          setSearch({ cabinet })
        }}
      />
    )
  }
  return <PanelSteps {...props} />
}
