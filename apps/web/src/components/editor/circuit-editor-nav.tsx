import * as React from "react"
import { Button } from "@workspace/ui/components/button"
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
import { circuitName } from "./circuit-editor-kinds"
import type { NavProps } from "./circuit-editor"

export function BreakerNav({
  circuits,
  current,
  done,
  onModuleChange,
}: NavProps) {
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
              <span className="truncate text-foreground/70">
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

export function BreakerStepper(props: NavProps) {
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

export function PrevNext(props: NavProps) {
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
