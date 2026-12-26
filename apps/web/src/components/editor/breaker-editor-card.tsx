import { SPARE_LABEL } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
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
import { AddThing } from "./breaker-editor-add"
import { ThingRow } from "./breaker-editor-thing"
import { DescribeBox } from "./describe-card"
import { CommitInput } from "./fields"

type CardProps = { panel: Panel; sw: Switch }
type Update = (patch: Partial<Switch>, merge: string) => void

function BreakerHeader({ sw, update }: { sw: Switch; update: Update }) {
  const { site } = useEditor()
  const feeder = site.panels
    .flatMap((p) => p.switches)
    .find((m) => m.id === sw.rcdId)
  const spare = sw.label === SPARE_LABEL
  return (
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-xl">
        <span className="tabular-nums">{sw.code}</span>
        {sw.rating !== "" && <Badge variant="secondary">{sw.rating}</Badge>}
        {feeder && <Badge variant="outline">Fed by {feeder.code}</Badge>}
      </CardTitle>
      <CardDescription className="sr-only">
        What {sw.code} feeds
      </CardDescription>
      <CardAction>
        <Button
          variant={spare ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={spare}
          onClick={() => {
            update({ label: spare ? "" : SPARE_LABEL }, "spare")
          }}
        >
          {spare ? "Marked as spare" : "Nothing on it"}
        </Button>
      </CardAction>
    </CardHeader>
  )
}

function LabelAndRating({ sw, update }: { sw: Switch; update: Update }) {
  return (
    <FieldGroup>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <Field>
          <FieldLabel htmlFor={`label-${sw.id}`}>Label</FieldLabel>
          <CommitInput
            id={`label-${sw.id}`}
            allowEmpty
            className="h-10 sm:h-9"
            value={sw.label}
            placeholder="e.g. Kitchen sockets"
            onCommit={(label) => {
              update({ label }, "label")
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`rating-${sw.id}`}>Rating</FieldLabel>
          <CommitInput
            id={`rating-${sw.id}`}
            allowEmpty
            className="h-10 sm:h-9"
            value={sw.rating}
            placeholder="Printed on it"
            onCommit={(rating) => {
              update({ rating }, "rating")
            }}
          />
        </Field>
      </div>
    </FieldGroup>
  )
}

function ThingList({ panel, sw }: CardProps) {
  return (
    <section
      className="flex flex-col gap-2"
      aria-label={`Things on ${sw.code}`}
    >
      <h3 className="text-sm font-medium">
        Lights, sockets and appliances{" "}
        <Badge variant="secondary">{sw.things.length}</Badge>
      </h3>
      {sw.things.length > 0 && (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {sw.things.map((p, i) => (
            <li key={p.id}>
              <ThingRow panel={panel} sw={sw} thing={p} index={i} />
            </li>
          ))}
        </ul>
      )}
      <AddThing panel={panel} sw={sw} />
    </section>
  )
}

export function BreakerCard({ panel, sw }: CardProps) {
  const { run } = useEditor()
  const update: Update = (patch, merge) => {
    run(
      { type: "switch.update", panelId: panel.id, switchId: sw.id, patch },
      { merge: `${merge}:${sw.id}` }
    )
  }
  return (
    <Card>
      <BreakerHeader sw={sw} update={update} />
      <CardContent className="flex flex-col gap-6">
        <LabelAndRating sw={sw} update={update} />
        <DescribeBox
          id={`describe-${sw.id}`}
          scopeCode={sw.code}
          panelId={panel.id}
          label={`What does ${sw.code} feed?`}
          placeholder="e.g. the kitchen sockets and the dishwasher"
        />
        <ThingList panel={panel} sw={sw} />
      </CardContent>
    </Card>
  )
}
