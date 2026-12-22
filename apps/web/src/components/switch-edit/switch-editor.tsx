import { SPARE_LABEL, nextUnmapped } from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

import { ItemLink } from "@/components/item-link"
import { AddThingForm } from "@/components/switch-edit/add-thing-form"
import { FIELD } from "@/components/switch-edit/field-size"
import { ThingForm } from "@/components/switch-edit/thing-form"
import { Chevron } from "@/components/switch-rows"
import { useEditor } from "@/lib/editor"

type EditorProps = { panel: PanelIndex; sw: PanelSwitch }

function EditableThing({
  panel,
  sw,
  thing,
}: EditorProps & { thing: ThingView }) {
  const [open, setOpen] = useState(false)
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        className="group flex min-h-11 w-full items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => {
          setOpen(!open)
        }}
      >
        <span className="min-w-0 flex-1">{thing.name}</span>
        <span className="shrink-0 text-muted-foreground">{thing.room}</span>
        <span className="shrink-0 text-sm font-medium text-primary">
          {open ? "Close" : "Change"}
        </span>
      </button>
      {open && <ThingForm panel={panel} sw={sw} thing={thing} />}
    </li>
  )
}

function NothingGoesDark({
  sw,
  onSpare,
}: {
  sw: PanelSwitch
  onSpare: () => void
}) {
  const { run } = useEditor()
  return (
    <Button
      variant="outline"
      className={FIELD}
      onClick={() => {
        const marked = run(
          {
            type: "switch.update",
            panelId: sw.panelId,
            switchId: sw.id,
            patch: { label: SPARE_LABEL },
          },
          { undoLabel: `${sw.code} is a spare` }
        )
        if (marked) onSpare()
      }}
    >
      Nothing goes dark
    </Button>
  )
}

export function NextSwitch({ panel, sw }: EditorProps) {
  const next = nextUnmapped(panel, sw)
  if (!next) return null
  return (
    <ItemLink
      itemKey={next.key}
      className="flex min-h-14 items-center gap-3 rounded-2xl border px-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex-1">
        {sw.things.length === 0 && sw.label === ""
          ? "Not sure? Skip to "
          : "Next: "}
        <span className="font-semibold">{next.code}</span>
      </span>
      <Chevron />
    </ItemLink>
  )
}

export function SwitchEditor({
  panel,
  sw,
  onSpare,
}: EditorProps & { onSpare: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      {sw.things.length > 0 && (
        <ul className="flex flex-col divide-y">
          {sw.things.map((thing) => (
            <EditableThing key={thing.id} panel={panel} sw={sw} thing={thing} />
          ))}
        </ul>
      )}
      <AddThingForm sw={sw} />
      {sw.things.length === 0 && sw.label === "" && (
        <NothingGoesDark sw={sw} onSpare={onSpare} />
      )}
    </div>
  )
}
