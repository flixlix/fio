import * as React from "react"
import { pointKindLabels, pointKinds } from "@workspace/core"
import type { Module, Panel, Point, PointKind } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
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
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { RiMore2Line } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { circuitsOf, kindIcon } from "./circuit-editor-kinds"
import { CommitInput } from "./fields"
import { RoomPicker } from "./room-picker"

type PointProps = {
  panel: Panel
  module: Module
  point: Point
  index: number
}

export function KindToggle({
  value,
  onChange,
  size = "default",
}: {
  value: PointKind
  onChange: (kind: PointKind) => void
  size?: "sm" | "default"
}) {
  const selected = React.useMemo(() => [value], [value])
  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      size={size}
      deselectable={false}
      value={selected}
      onValueChange={(v) => {
        const kind = pointKinds.find((k) => k === v[0]) ?? null
        if (kind !== null) onChange(kind)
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

function MoveToBreaker({ panel, module, point }: Omit<PointProps, "index">) {
  const { run } = useEditor()
  const others = circuitsOf(panel).filter((m) => m.id !== module.id)
  if (others.length === 0) return null
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Move to breaker</DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-h-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Breakers</DropdownMenuLabel>
          {others.map((m) => (
            <DropdownMenuItem
              key={m.id}
              onSelect={() => {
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
              }}
            >
              <span className="w-9 font-semibold tabular-nums">{m.code}</span>
              <span className="truncate text-muted-foreground">{m.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

function PointMenu({ panel, module, point, index }: PointProps) {
  const { run } = useEditor()
  const moveTo = (at: number) => {
    run({
      type: "point.move",
      panelId: panel.id,
      pointId: point.id,
      toModuleId: module.id,
      index: at,
    })
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={(props) => (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`More for ${point.name}`}
            {...props}
          >
            <RiMore2Line />
          </Button>
        )}
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuItem
            disabled={index === 0}
            onSelect={() => {
              moveTo(index - 1)
            }}
          >
            Move up
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={index === module.points.length - 1}
            onSelect={() => {
              moveTo(index + 1)
            }}
          >
            Move down
          </DropdownMenuItem>
          <MoveToBreaker panel={panel} module={module} point={point} />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              run(
                {
                  type: "point.remove",
                  panelId: panel.id,
                  moduleId: module.id,
                  pointId: point.id,
                },
                { undoLabel: `Removed ${point.name}` }
              )
            }}
          >
            Remove
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function PointRow(props: PointProps) {
  const { panel, module, point } = props
  const { run } = useEditor()
  const update = (patch: Partial<Point>, merge = "") => {
    run(
      {
        type: "point.update",
        panelId: panel.id,
        moduleId: module.id,
        pointId: point.id,
        patch,
      },
      merge === "" ? {} : { merge: `${merge}:${point.id}` }
    )
  }
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-2 sm:grid-cols-[auto_minmax(0,1fr)_11rem_auto]">
      <KindToggle
        size="sm"
        value={point.kind}
        onChange={(kind) => {
          update({ kind })
        }}
      />
      <CommitInput
        aria-label="Name"
        value={point.name}
        onCommit={(name) => {
          update({ name }, "name")
        }}
      />
      <div className="col-span-2 col-start-2 row-start-2 sm:col-span-1 sm:col-start-auto sm:row-start-auto">
        <RoomPicker
          size="sm"
          value={point.roomId}
          onChange={(roomId) => {
            update({ roomId })
          }}
        />
      </div>
      <PointMenu {...props} />
    </div>
  )
}
