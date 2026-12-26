import * as React from "react"
import { thingSwitches } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useEditor } from "@/lib/editor"
import { isEditableTarget } from "@/lib/hooks"
import { BreakerCard } from "./breaker-editor-card"
import { usePanel } from "./panel-editor-hooks"
import { PanelSwitcher } from "./panel-editor-switcher"
import { BreakerNav, BreakerStepper, PrevNext } from "./breaker-editor-nav"

export type NavProps = {
  breakers: Switch[]
  current: Switch
  index: number
  done: number
  onSwitchChange: (id: string) => void
}

function pickCurrent(breakers: Switch[], switchId: string | undefined) {
  return (
    breakers.find((m) => m.id === switchId) ??
    breakers.find((m) => m.things.length === 0 && m.label === "") ??
    breakers[0] ??
    null
  )
}

function bracketDelta(e: KeyboardEvent) {
  if (isEditableTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return 0
  if (e.key === "]") return 1
  if (e.key === "[") return -1
  return 0
}

function useBreakerKeys(
  breakers: Switch[],
  index: number,
  onSwitchChange: (id: string) => void
) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const delta = bracketDelta(e)
      if (delta === 0) return
      const next = breakers[index + delta]
      if (next) {
        e.preventDefault()
        onSwitchChange(next.id)
      }
    }
    globalThis.addEventListener("keydown", onKey)
    return () => {
      globalThis.removeEventListener("keydown", onKey)
    }
  }, [breakers, index, onSwitchChange])
}

function NoBreakers({ panel }: { panel: Panel }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>No breakers on {panel.name}</EmptyTitle>
        <EmptyDescription>
          Add breakers in the panel step first.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

export function BreakerEditor({
  panelId,
  switchId,
  onPanelChange,
  onSwitchChange,
}: {
  panelId?: string
  switchId?: string
  onPanelChange: (id: string) => void
  onSwitchChange: (id: string) => void
}) {
  const { site } = useEditor()
  const panel = usePanel(panelId)
  const breakers = React.useMemo(
    () => (panel ? thingSwitches(site, [panel]) : []),
    [panel, site]
  )
  const current = pickCurrent(breakers, switchId)
  const index = current ? breakers.indexOf(current) : -1
  const currentId = current?.id ?? null

  React.useEffect(() => {
    if (currentId !== null && currentId !== switchId) onSwitchChange(currentId)
  }, [currentId, switchId, onSwitchChange])
  useBreakerKeys(breakers, index, onSwitchChange)

  if (!panel) return <PanelSwitcher panel={null} onChange={onPanelChange} />
  if (!current) return <NoBreakers panel={panel} />

  const nav = {
    breakers,
    current,
    index,
    done: breakers.filter((m) => m.things.length > 0 || m.label !== "").length,
    onSwitchChange,
  }
  return (
    <div className="flex flex-col gap-4">
      <PanelSwitcher panel={panel} onChange={onPanelChange} allowAdd={false} />
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        <BreakerNav {...nav} />
        <div className="flex flex-col gap-4">
          <BreakerStepper {...nav} />
          <BreakerCard key={current.id} panel={panel} sw={current} />
          <PrevNext {...nav} />
        </div>
      </div>
    </div>
  )
}
