import * as React from "react"
import { pointKindLabels, pointKinds } from "@workspace/core"
import type { Module, Panel, Point, PointKind } from "@workspace/core"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useEditor } from "@/lib/editor"
import { kindIcon } from "./circuit-editor-kinds"
import { CommitInput } from "./fields"
import { RoomPicker } from "./room-picker"
import { PointMenu } from "./circuit-editor-point-menu"

export type PointProps = {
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
