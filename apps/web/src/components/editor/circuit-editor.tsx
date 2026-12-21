import * as React from "react"
import type { Module, Panel } from "@workspace/core"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { isEditableTarget } from "@/lib/hooks"
import { CircuitCard } from "./circuit-editor-card"
import { circuitsOf } from "./circuit-editor-kinds"
import { usePanel } from "./panel-editor-hooks"
import { PanelSwitcher } from "./panel-editor-switcher"
import { BreakerNav, BreakerStepper, PrevNext } from "./circuit-editor-nav"

export type NavProps = {
  circuits: Module[]
  current: Module
  index: number
  done: number
  onModuleChange: (id: string) => void
}

function pickCurrent(circuits: Module[], moduleId: string | undefined) {
  return (
    circuits.find((m) => m.id === moduleId) ??
    circuits.find((m) => m.type === "breaker" && m.points.length === 0) ??
    circuits[0] ??
    null
  )
}

function isDone(m: Module) {
  return m.points.length > 0 || m.label === "Spare"
}

function bracketDelta(e: KeyboardEvent) {
  if (isEditableTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return 0
  if (e.key === "]") return 1
  if (e.key === "[") return -1
  return 0
}

function useBreakerKeys(
  circuits: Module[],
  index: number,
  onModuleChange: (id: string) => void
) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const delta = bracketDelta(e)
      if (delta === 0) return
      const next = circuits[index + delta]
      if (next) {
        e.preventDefault()
        onModuleChange(next.id)
      }
    }
    globalThis.addEventListener("keydown", onKey)
    return () => {
      globalThis.removeEventListener("keydown", onKey)
    }
  }, [circuits, index, onModuleChange])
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

export function CircuitEditor({
  panelId,
  moduleId,
  onPanelChange,
  onModuleChange,
}: {
  panelId?: string
  moduleId?: string
  onPanelChange: (id: string) => void
  onModuleChange: (id: string) => void
}) {
  const panel = usePanel(panelId)
  const circuits = React.useMemo(
    () => (panel ? circuitsOf(panel) : []),
    [panel]
  )
  const current = pickCurrent(circuits, moduleId)
  const index = current ? circuits.indexOf(current) : -1
  const currentId = current?.id ?? null

  React.useEffect(() => {
    if (currentId !== null && currentId !== moduleId) onModuleChange(currentId)
  }, [currentId, moduleId, onModuleChange])
  useBreakerKeys(circuits, index, onModuleChange)

  if (!panel) return <PanelSwitcher panel={null} onChange={onPanelChange} />
  if (!current) return <NoBreakers panel={panel} />

  const nav = {
    circuits,
    current,
    index,
    done: circuits.filter((m) => isDone(m)).length,
    onModuleChange,
  }
  return (
    <div className="flex flex-col gap-4">
      <PanelSwitcher panel={panel} onChange={onPanelChange} allowAdd={false} />
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        <BreakerNav {...nav} />
        <div className="flex flex-col gap-4">
          <BreakerStepper {...nav} />
          <CircuitCard key={current.id} panel={panel} module={current} />
          <PrevNext {...nav} />
        </div>
      </div>
    </div>
  )
}
