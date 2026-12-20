import * as React from "react"
import {
  guessPointKind,
  newPoint,
  pointKindLabels,
  pointKinds,
  type Module,
  type Panel,
  type Point,
  type PointKind,
} from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
} from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCheckboxCircleFill,
  RiFridgeLine,
  RiLightbulbLine,
  RiMore2Line,
  RiPlugLine,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { isEditableTarget } from "@/lib/hooks"
import { DescribeBox } from "./describe-card"
import { CommitInput, splitList } from "./fields"
import { PanelSwitcher, usePanel } from "./panel-editor"
import { RoomPicker } from "./room-picker"

export const kindIcon: Record<PointKind, typeof RiLightbulbLine> = {
  light: RiLightbulbLine,
  socket: RiPlugLine,
  appliance: RiFridgeLine,
}

function circuitsOf(panel: Panel) {
  return panel.modules.filter((m) => m.type === "breaker" || m.type === "other")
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
  const current =
    circuits.find((m) => m.id === moduleId) ??
    circuits.find((m) => m.type === "breaker" && m.points.length === 0) ??
    circuits[0] ??
    null
  const index = current ? circuits.indexOf(current) : -1
  const done = circuits.filter(
    (m) => m.points.length > 0 || m.label === "Spare"
  ).length

  const currentId = current?.id
  React.useEffect(() => {
    if (currentId && currentId !== moduleId) onModuleChange(currentId)
  }, [currentId, moduleId, onModuleChange])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey)
        return
      if (e.key === "]" || e.key === "[") {
        const next = circuits[index + (e.key === "]" ? 1 : -1)]
        if (next) {
          e.preventDefault()
          onModuleChange(next.id)
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [circuits, index, onModuleChange])

  if (!panel) return <PanelSwitcher panel={null} onChange={onPanelChange} />
  if (!current)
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

  const go = (delta: number) => {
    const next = circuits[index + delta]
    if (next) onModuleChange(next.id)
  }

  return (
    <div className="flex flex-col gap-4">
      <PanelSwitcher panel={panel} onChange={onPanelChange} allowAdd={false} />
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        <nav
          aria-label="Breakers"
          className="hidden lg:sticky lg:top-20 lg:block"
        >
          <p className="mb-2 text-xs text-muted-foreground">
            {done} of {circuits.length} described
          </p>
          <ul className="flex max-h-[calc(100dvh-12rem)] flex-col gap-0.5 overflow-y-auto pr-1">
            {circuits.map((m) => (
              <li key={m.id}>
                <Button
                  variant={m.id === current.id ? "secondary" : "ghost"}
                  className="w-full justify-start"
                  aria-current={m.id === current.id ? "true" : undefined}
                  onClick={() => onModuleChange(m.id)}
                >
                  <span className="w-9 shrink-0 text-left font-semibold tabular-nums">
                    {m.code}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {m.label || "—"}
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

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 lg:hidden">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Previous breaker"
              disabled={index <= 0}
              onClick={() => go(-1)}
            >
              <RiArrowLeftSLine />
            </Button>
            <Select
              items={circuits.map((m) => ({
                value: m.id,
                label: `${m.code}${m.label ? ` · ${m.label}` : ""}`,
              }))}
              value={current.id}
              onValueChange={(v) => v && onModuleChange(String(v))}
            >
              <SelectTrigger aria-label="Breaker" className="h-9 flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {circuits.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.code}
                      {m.label ? ` · ${m.label}` : ""}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Next breaker"
              disabled={index >= circuits.length - 1}
              onClick={() => go(1)}
            >
              <RiArrowRightSLine />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground lg:hidden">
            {index + 1} of {circuits.length} · {done} described
          </p>

          <CircuitCard key={current.id} panel={panel} module={current} />

          <div className="flex justify-between gap-2">
            <Button
              variant="ghost"
              disabled={index <= 0}
              onClick={() => go(-1)}
            >
              <RiArrowLeftSLine data-icon="inline-start" />
              {circuits[index - 1]?.code ?? "Previous"}
            </Button>
            <Button
              variant="secondary"
              disabled={index >= circuits.length - 1}
              onClick={() => go(1)}
            >
              Next: {circuits[index + 1]?.code ?? "—"}
              <RiArrowRightSLine data-icon="inline-end" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CircuitCard({ panel, module }: { panel: Panel; module: Module }) {
  const { run } = useEditor()
  const rcd = panel.modules.find((m) => m.id === module.rcdId)
  const update = (patch: Partial<Module>, merge: string) =>
    run(
      { type: "module.update", panelId: panel.id, moduleId: module.id, patch },
      { merge: `${merge}:${module.id}` }
    )
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <span className="tabular-nums">{module.code}</span>
          {module.rating && <Badge variant="secondary">{module.rating}</Badge>}
          {rcd && <Badge variant="outline">behind {rcd.code}</Badge>}
        </CardTitle>
        <CardDescription className="sr-only">
          What {module.code} feeds
        </CardDescription>
        <CardAction>
          <Button
            variant={module.label === "Spare" ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={module.label === "Spare"}
            onClick={() =>
              update(
                { label: module.label === "Spare" ? "" : "Spare" },
                "spare"
              )
            }
          >
            Spare
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <FieldGroup>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <Field>
              <FieldLabel htmlFor={`label-${module.id}`}>Label</FieldLabel>
              <CommitInput
                id={`label-${module.id}`}
                allowEmpty
                className="h-10 sm:h-9"
                value={module.label}
                placeholder="e.g. Kitchen sockets"
                onCommit={(label) => update({ label }, "label")}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`rating-${module.id}`}>Rating</FieldLabel>
              <CommitInput
                id={`rating-${module.id}`}
                allowEmpty
                className="h-10 sm:h-9"
                value={module.rating}
                placeholder="B16"
                onCommit={(rating) => update({ rating }, "rating")}
              />
            </Field>
          </div>
        </FieldGroup>

        <DescribeBox
          id={`describe-${module.id}`}
          scopeCode={module.code}
          panelId={panel.id}
          label={`What does ${module.code} feed?`}
          placeholder="e.g. the kitchen sockets and the dishwasher"
        />

        <section
          className="flex flex-col gap-2"
          aria-label={`Things on ${module.code}`}
        >
          <h3 className="text-sm font-medium">
            Lights, sockets and appliances{" "}
            <Badge variant="secondary">{module.points.length}</Badge>
          </h3>
          {module.points.length > 0 && (
            <ul className="flex flex-col divide-y rounded-2xl border">
              {module.points.map((p, i) => (
                <li key={p.id}>
                  <PointRow panel={panel} module={module} point={p} index={i} />
                </li>
              ))}
            </ul>
          )}
          <AddPoint panel={panel} module={module} />
        </section>
      </CardContent>
    </Card>
  )
}

function KindToggle({
  value,
  onChange,
  size = "default",
}: {
  value: PointKind
  onChange: (kind: PointKind) => void
  size?: "sm" | "default"
}) {
  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      size={size}
      deselectable={false}
      value={[value]}
      onValueChange={(v) => {
        const kind = pointKinds.find((k) => k === v[0])
        if (kind) onChange(kind)
      }}
      aria-label="Kind"
    >
      {pointKinds.map((k) => {
        const Icon = kindIcon[k]
        return (
          <ToggleGroupItem
            key={k}
            value={k}
            aria-label={pointKindLabels[k]}
            title={pointKindLabels[k]}
          >
            <Icon />
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}

function PointRow({
  panel,
  module,
  point,
  index,
}: {
  panel: Panel
  module: Module
  point: Point
  index: number
}) {
  const { run } = useEditor()
  const update = (patch: Partial<Point>, merge?: string) =>
    run(
      {
        type: "point.update",
        panelId: panel.id,
        moduleId: module.id,
        pointId: point.id,
        patch,
      },
      merge ? { merge: `${merge}:${point.id}` } : {}
    )
  const others = circuitsOf(panel).filter((m) => m.id !== module.id)
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-2 sm:grid-cols-[auto_minmax(0,1fr)_11rem_auto]">
      <KindToggle
        size="sm"
        value={point.kind}
        onChange={(kind) => update({ kind })}
      />
      <CommitInput
        aria-label="Name"
        value={point.name}
        onCommit={(name) => update({ name }, "name")}
      />
      <div className="col-span-2 col-start-2 row-start-2 sm:col-span-1 sm:col-start-auto sm:row-start-auto">
        <RoomPicker
          size="sm"
          value={point.roomId}
          onChange={(roomId) => update({ roomId })}
        />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`More for ${point.name}`}
            >
              <RiMore2Line />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={index === 0}
              onSelect={() =>
                run({
                  type: "point.move",
                  panelId: panel.id,
                  pointId: point.id,
                  toModuleId: module.id,
                  index: index - 1,
                })
              }
            >
              Move up
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={index === module.points.length - 1}
              onSelect={() =>
                run({
                  type: "point.move",
                  panelId: panel.id,
                  pointId: point.id,
                  toModuleId: module.id,
                  index: index + 1,
                })
              }
            >
              Move down
            </DropdownMenuItem>
            {others.length > 0 && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>Move to breaker</DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="max-h-72">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Breakers</DropdownMenuLabel>
                    {others.map((m) => (
                      <DropdownMenuItem
                        key={m.id}
                        onSelect={() =>
                          run(
                            {
                              type: "point.move",
                              panelId: panel.id,
                              pointId: point.id,
                              toModuleId: m.id,
                              index: m.points.length,
                            },
                            { undoLabel: `Moved ${point.name} to ${m.code}` }
                          )
                        }
                      >
                        <span className="w-9 font-semibold tabular-nums">
                          {m.code}
                        </span>
                        <span className="truncate text-muted-foreground">
                          {m.label}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() =>
                run(
                  {
                    type: "point.remove",
                    panelId: panel.id,
                    moduleId: module.id,
                    pointId: point.id,
                  },
                  { undoLabel: `Removed ${point.name}` }
                )
              }
            >
              Remove
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function lastRoom(module: Module) {
  return module.points[module.points.length - 1]?.roomId ?? null
}

function AddPoint({ panel, module }: { panel: Panel; module: Module }) {
  const { run } = useEditor()
  const [name, setName] = React.useState("")
  const [kind, setKind] = React.useState<PointKind>("socket")
  const [kindTouched, setKindTouched] = React.useState(false)
  const [roomId, setRoomId] = React.useState<string | null>(() =>
    lastRoom(module)
  )
  const inputRef = React.useRef<HTMLInputElement>(null)

  const submit = () => {
    const names = splitList(name)
    if (!names.length) return
    const points = names.map((n) =>
      newPoint(
        n,
        names.length > 1 || !kindTouched ? guessPointKind(n) : kind,
        roomId
      )
    )
    if (
      run({ type: "point.add", panelId: panel.id, moduleId: module.id, points })
    ) {
      setName("")
      setKindTouched(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-2xl border border-dashed p-2",
        "sm:grid sm:grid-cols-[auto_minmax(0,1fr)_11rem_auto] sm:items-center"
      )}
    >
      <div className="flex items-center gap-2 sm:contents">
        <KindToggle
          value={kind}
          onChange={(k) => {
            setKind(k)
            setKindTouched(true)
          }}
        />
        <Input
          ref={inputRef}
          aria-label="New light, socket or appliance"
          placeholder="e.g. Ceiling light, or several: oven, hood"
          value={name}
          enterKeyHint="enter"
          onChange={(e) => {
            setName(e.target.value)
            if (!kindTouched && e.target.value.trim())
              setKind(guessPointKind(e.target.value))
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              submit()
            }
          }}
        />
      </div>
      <div className="flex items-center gap-2 sm:contents">
        <RoomPicker
          value={roomId}
          onChange={setRoomId}
          label="Room for new item"
        />
        <Button onClick={submit} disabled={!name.trim()}>
          <RiAddLine data-icon="inline-start" />
          Add
        </Button>
      </div>
    </div>
  )
}
