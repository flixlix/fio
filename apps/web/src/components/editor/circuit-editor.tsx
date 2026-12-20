import * as React from "react"
import type { Module, Panel } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCheckboxCircleFill,
} from "@remixicon/react"

import { isEditableTarget } from "@/lib/hooks"
import { CircuitCard } from "./circuit-editor-card"
import { circuitName, circuitsOf } from "./circuit-editor-kinds"
import { usePanel } from "./panel-editor-hooks"
import { PanelSwitcher } from "./panel-editor-switcher"

type NavProps = {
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

function BreakerNav({ circuits, current, done, onModuleChange }: NavProps) {
  return (
    <nav aria-label="Breakers" className="hidden lg:sticky lg:top-20 lg:block">
      <p className="mb-2 text-xs text-muted-foreground">
        {done} of {circuits.length} described
      </p>
      <ul className="flex max-h-[calc(100dvh-12rem)] flex-col gap-0.5 overflow-y-auto pr-1">
        {circuits.map((m) => (
          <li key={m.id}>
            <Button
              variant={m.id === current.id ? "secondary" : "ghost"}
              className="w-full justify-start"
              aria-current={m.id === current.id ? "true" : false}
              onClick={() => {
                onModuleChange(m.id)
              }}
            >
              <span className="w-9 shrink-0 text-left font-semibold tabular-nums">
                {m.code}
              </span>
              <span className="truncate text-muted-foreground">
                {m.label === "" ? "—" : m.label}
              </span>
              {m.points.length > 0 && (
                <RiCheckboxCircleFill
                  data-icon="inline-end"
                  className="ms-auto text-primary"
                />
              )}
            </Button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function BreakerSelect({ circuits, current, onModuleChange }: NavProps) {
  const items = React.useMemo(
    () => circuits.map((m) => ({ value: m.id, label: circuitName(m) })),
    [circuits]
  )
  return (
    <Select
      items={items}
      value={current.id}
      onValueChange={(v) => {
        if (typeof v === "string" && v !== "") onModuleChange(v)
      }}
    >
      <SelectTrigger aria-label="Breaker" className="h-9 flex-1">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {circuits.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {circuitName(m)}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function go(props: NavProps, delta: number) {
  const next = props.circuits[props.index + delta]
  if (next) props.onModuleChange(next.id)
}

function BreakerStepper(props: NavProps) {
  const { circuits, index, done } = props
  return (
    <>
      <div className="flex items-center gap-2 lg:hidden">
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Previous breaker"
          disabled={index <= 0}
          onClick={() => {
            go(props, -1)
          }}
        >
          <RiArrowLeftSLine />
        </Button>
        <BreakerSelect {...props} />
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Next breaker"
          disabled={index >= circuits.length - 1}
          onClick={() => {
            go(props, 1)
          }}
        >
          <RiArrowRightSLine />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground lg:hidden">
        {index + 1} of {circuits.length} · {done} described
      </p>
    </>
  )
}

function PrevNext(props: NavProps) {
  const { circuits, index } = props
  return (
    <div className="flex justify-between gap-2">
      <Button
        variant="ghost"
        disabled={index <= 0}
        onClick={() => {
          go(props, -1)
        }}
      >
        <RiArrowLeftSLine data-icon="inline-start" />
        {circuits[index - 1]?.code ?? "Previous"}
      </Button>
      <Button
        variant="secondary"
        disabled={index >= circuits.length - 1}
        onClick={() => {
          go(props, 1)
        }}
      >
        Next: {circuits[index + 1]?.code ?? "—"}
        <RiArrowRightSLine data-icon="inline-end" />
      </Button>
    </div>
  )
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
