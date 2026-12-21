import { duplicateModuleOp } from "@workspace/core"
import type { Module, Panel } from "@workspace/core"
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
  module: Module
  onDeleted: () => void
  onSelect: (id: string) => void
  onEditCircuit: ((moduleId: string) => void) | undefined
}

function CircuitSummary({
  module,
  onEditCircuit,
}: Pick<InspectorProps, "module" | "onEditCircuit">) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2">
      <span className="text-sm">
        Feeds <Badge variant="secondary">{module.points.length}</Badge>{" "}
        {module.points.length === 1 ? "thing" : "things"}
      </span>
      {onEditCircuit && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            onEditCircuit(module.id)
          }}
        >
          Edit circuit
        </Button>
      )}
    </div>
  )
}

function InspectorActions({
  panel,
  module,
  onDeleted,
  onSelect,
}: Omit<InspectorProps, "onEditCircuit">) {
  const { run } = useEditor()
  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        className="flex-1"
        onClick={() => {
          const op = duplicateModuleOp(panel, module.id)
          if (op?.type === "module.add" && run(op)) {
            onSelect(op.modules[0]?.id ?? module.id)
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
              type: "module.remove",
              panelId: panel.id,
              moduleIds: [module.id],
            },
            { undoLabel: `Deleted ${module.code}` }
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

export function ModuleInspector(props: InspectorProps) {
  const { panel, module, onEditCircuit } = props
  const { run } = useEditor()
  const update = (patch: Partial<Module>, merge = "") => {
    run(
      { type: "module.update", panelId: panel.id, moduleId: module.id, patch },
      merge === "" ? {} : { merge: `${merge}:${module.id}` }
    )
  }
  const move = (row: number, index: number) => {
    run({
      type: "module.move",
      panelId: panel.id,
      moduleId: module.id,
      row,
      index,
    })
  }
  const assignable = module.type === "breaker" || module.type === "other"

  return (
    <FieldGroup className="gap-5">
      <CodeAndLabel panel={panel} module={module} update={update} />
      <TypeField module={module} update={update} />
      <RatingField module={module} update={update} />
      {assignable && <RcdField panel={panel} module={module} update={update} />}
      <WidthAndPosition
        panel={panel}
        module={module}
        update={update}
        move={move}
      />
      {module.type === "breaker" && (
        <CircuitSummary module={module} onEditCircuit={onEditCircuit} />
      )}
      <InspectorActions {...props} />
    </FieldGroup>
  )
}
