import { duplicateSwitchOp } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import { RiDeleteBinLine, RiFileCopyLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import {
  CodeAndLabel,
  RatingField,
  RcdField,
  TypeField,
} from "./panel-editor-inspector-fields"
import { WidthAndPosition } from "./panel-editor-position"

type InspectorProps = {
  panel: Panel
  sw: Switch
  onDeleted: () => void
  onSelect: (id: string) => void
  onEditBreaker: ((switchId: string) => void) | undefined
}

function BreakerSummary({
  sw,
  onEditBreaker,
}: Pick<InspectorProps, "sw" | "onEditBreaker">) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2">
      <span className="text-sm">
        Feeds <Badge variant="secondary">{sw.things.length}</Badge>{" "}
        {sw.things.length === 1 ? "thing" : "things"}
      </span>
      {onEditBreaker && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            onEditBreaker(sw.id)
          }}
        >
          Edit breaker
        </Button>
      )}
    </div>
  )
}

function InspectorActions({
  panel,
  sw,
  onDeleted,
  onSelect,
}: Omit<InspectorProps, "onEditBreaker">) {
  const { run } = useEditor()
  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        className="flex-1"
        onClick={() => {
          const op = duplicateSwitchOp(panel, sw.id)
          if (op?.type === "switch.add" && run(op)) {
            onSelect(op.switches[0]?.id ?? sw.id)
          }
        }}
      >
        <RiFileCopyLine data-icon="inline-start" />
        Duplicate
      </Button>
      <Button
        variant="destructive"
        className="flex-1"
        onClick={() => {
          run(
            {
              type: "switch.remove",
              panelId: panel.id,
              switchIds: [sw.id],
            },
            { undoLabel: `Deleted ${sw.code}` }
          )
          onDeleted()
        }}
      >
        <RiDeleteBinLine data-icon="inline-start" />
        Delete
      </Button>
    </div>
  )
}

export function SwitchInspector(props: InspectorProps) {
  const { panel, sw, onEditBreaker } = props
  const { run } = useEditor()
  const update = (patch: Partial<Switch>, merge = "") => {
    run(
      { type: "switch.update", panelId: panel.id, switchId: sw.id, patch },
      merge === "" ? {} : { merge: `${merge}:${sw.id}` }
    )
  }
  const move = (row: number, index: number) => {
    run({
      type: "switch.move",
      panelId: panel.id,
      switchId: sw.id,
      row,
      index,
    })
  }
  const assignable = sw.type === "breaker" || sw.type === "other"

  return (
    <FieldGroup className="gap-5">
      <CodeAndLabel panel={panel} sw={sw} update={update} />
      <TypeField sw={sw} update={update} />
      <RatingField sw={sw} update={update} />
      {assignable && <RcdField panel={panel} sw={sw} update={update} />}
      <WidthAndPosition panel={panel} sw={sw} update={update} move={move} />
      {sw.type === "breaker" && (
        <BreakerSummary sw={sw} onEditBreaker={onEditBreaker} />
      )}
      <InspectorActions {...props} />
    </FieldGroup>
  )
}
