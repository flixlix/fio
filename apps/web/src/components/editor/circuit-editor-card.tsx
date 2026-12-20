import type { Module, Panel } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"

import { useEditor } from "@/lib/editor"
import { AddPoint } from "./circuit-editor-add"
import { PointRow } from "./circuit-editor-point"
import { DescribeBox } from "./describe-card"
import { CommitInput } from "./fields"

type CardProps = { panel: Panel; module: Module }
type Update = (patch: Partial<Module>, merge: string) => void

const SPARE = "Spare"

function CircuitHeader({
  panel,
  module,
  update,
}: CardProps & { update: Update }) {
  const rcd = panel.modules.find((m) => m.id === module.rcdId)
  const spare = module.label === SPARE
  return (
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-xl">
        <span className="tabular-nums">{module.code}</span>
        {module.rating !== "" && (
          <Badge variant="secondary">{module.rating}</Badge>
        )}
        {rcd && <Badge variant="outline">behind {rcd.code}</Badge>}
      </CardTitle>
      <CardDescription className="sr-only">
        What {module.code} feeds
      </CardDescription>
      <CardAction>
        <Button
          variant={spare ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={spare}
          onClick={() => {
            update({ label: spare ? "" : SPARE }, "spare")
          }}
        >
          Spare
        </Button>
      </CardAction>
    </CardHeader>
  )
}

function LabelAndRating({
  module,
  update,
}: {
  module: Module
  update: Update
}) {
  return (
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
            onCommit={(label) => {
              update({ label }, "label")
            }}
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
            onCommit={(rating) => {
              update({ rating }, "rating")
            }}
          />
        </Field>
      </div>
    </FieldGroup>
  )
}

function PointList({ panel, module }: CardProps) {
  return (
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
  )
}

export function CircuitCard({ panel, module }: CardProps) {
  const { run } = useEditor()
  const update: Update = (patch, merge) => {
    run(
      { type: "module.update", panelId: panel.id, moduleId: module.id, patch },
      { merge: `${merge}:${module.id}` }
    )
  }
  return (
    <Card>
      <CircuitHeader panel={panel} module={module} update={update} />
      <CardContent className="flex flex-col gap-6">
        <LabelAndRating module={module} update={update} />
        <DescribeBox
          id={`describe-${module.id}`}
          scopeCode={module.code}
          panelId={panel.id}
          label={`What does ${module.code} feed?`}
          placeholder="e.g. the kitchen sockets and the dishwasher"
        />
        <PointList panel={panel} module={module} />
      </CardContent>
    </Card>
  )
}
