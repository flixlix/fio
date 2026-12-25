import * as React from "react"
import { switchName } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react"
import type { NavProps } from "./breaker-editor"

export function BreakerNav({
  breakers,
  current,
  done,
  onSwitchChange,
}: NavProps) {
  return (
    <nav aria-label="Breakers" className="hidden lg:sticky lg:top-20 lg:block">
      <p className="mb-2 text-xs text-muted-foreground">
        {done} of {breakers.length} done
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
                <span className="ms-auto shrink-0 text-muted-foreground tabular-nums">
                  {m.things.length}
                  <span className="sr-only">
                    {m.things.length === 1 ? " thing" : " things"}
                  </span>
                </span>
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
    () => breakers.map((m) => ({ value: m.id, label: switchName(m) })),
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
              {switchName(m)}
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

export function BreakerStepper(props: NavProps) {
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
        {done} of {breakers.length} done
      </p>
    </>
  )
}

export function PrevNext(props: NavProps) {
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
