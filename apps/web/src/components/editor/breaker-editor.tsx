import * as React from "react"
import type { Panel, Switch } from "@workspace/core"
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
import { BreakerCard } from "./breaker-editor-card"
import { breakerName, breakersOf } from "./breaker-editor-kinds"
import { usePanel } from "./panel-editor-hooks"
import { PanelSwitcher } from "./panel-editor-switcher"

type NavProps = {
  breakers: Switch[]
  current: Switch
  index: number
  done: number
  onSwitchChange: (id: string) => void
}

function pickCurrent(breakers: Switch[], switchId: string | undefined) {
  return (
    breakers.find((m) => m.id === switchId) ??
    breakers.find((m) => m.type === "breaker" && m.things.length === 0) ??
    breakers[0] ??
    null
  )
}

function isDone(m: Switch) {
  return m.things.length > 0 || m.label === "Spare"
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

function BreakerNav({ breakers, current, done, onSwitchChange }: NavProps) {
  return (
    <nav aria-label="Breakers" className="hidden lg:sticky lg:top-20 lg:block">
      <p className="mb-2 text-xs text-muted-foreground">
        {done} of {breakers.length} described
      </p>
      <ul className="flex max-h-[calc(100dvh-12rem)] flex-col gap-0.5 overflow-y-auto pr-1">
        {breakers.map((m) => (
          <li key={m.id}>
            <Button
              variant={m.id === current.id ? "secondary" : "ghost"}
              className="w-full justify-start"
              aria-current={m.id === current.id ? "true" : false}
              onClick={() => {
                onSwitchChange(m.id)
              }}
            >
              <span className="w-9 shrink-0 text-left font-semibold tabular-nums">
                {m.code}
              </span>
              <span className="truncate text-foreground/70">
                {m.label === "" ? "—" : m.label}
              </span>
              {m.things.length > 0 && (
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

function BreakerSelect({ breakers, current, onSwitchChange }: NavProps) {
  const items = React.useMemo(
    () => breakers.map((m) => ({ value: m.id, label: breakerName(m) })),
    [breakers]
  )
  return (
    <Select
      items={items}
      value={current.id}
      onValueChange={(v) => {
        if (typeof v === "string" && v !== "") onSwitchChange(v)
      }}
    >
      <SelectTrigger aria-label="Breaker" className="h-9 flex-1">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {breakers.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {breakerName(m)}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function go(props: NavProps, delta: number) {
  const next = props.breakers[props.index + delta]
  if (next) props.onSwitchChange(next.id)
}

function BreakerStepper(props: NavProps) {
  const { breakers, index, done } = props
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
          disabled={index >= breakers.length - 1}
          onClick={() => {
            go(props, 1)
          }}
        >
          <RiArrowRightSLine />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground lg:hidden">
        {index + 1} of {breakers.length} · {done} described
      </p>
    </>
  )
}

function PrevNext(props: NavProps) {
  const { breakers, index } = props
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
        {breakers[index - 1]?.code ?? "Previous"}
      </Button>
      <Button
        variant="secondary"
        disabled={index >= breakers.length - 1}
        onClick={() => {
          go(props, 1)
        }}
      >
        Next: {breakers[index + 1]?.code ?? "—"}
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
  const panel = usePanel(panelId)
  const breakers = React.useMemo(
    () => (panel ? breakersOf(panel) : []),
    [panel]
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
    done: breakers.filter((m) => isDone(m)).length,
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
