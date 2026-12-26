import {
  SPARE_LABEL,
  duplicateSwitchOp,
  indexPanelOf,
  mapsThings,
  positionSentence,
} from "@workspace/core"
import type { PanelIndex, PanelSwitch, Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"
import type { ElementType, ReactNode } from "react"

import { CommitInput } from "@/components/editor/fields"
import {
  RatingField,
  TypeField,
} from "@/components/editor/panel-editor-inspector-fields"
import { WidthAndPosition } from "@/components/editor/panel-editor-position"
import { CodeField } from "@/components/panel-page/code-field"
import { PanelRelation } from "@/components/panel-page/panel-relation"
import { useOpenSwitch } from "@/components/panel-page/use-open-switch"
import { ThingsEditor } from "@/components/switch-edit/switch-editor"
import { useEditor } from "@/lib/editor"
import { useSelection } from "@/lib/selection"
import { useSite } from "@/lib/site-context"

type FormProps = { panel: PanelIndex; sw: PanelSwitch }

function useSwitchUpdate(sw: PanelSwitch) {
  const { run } = useEditor()
  return (patch: Partial<Switch>, merge = "") => {
    run(
      {
        type: "switch.update",
        panelId: sw.panelId,
        switchId: sw.id,
        patch,
      },
      merge === "" ? {} : { merge: `${merge}:${sw.id}` }
    )
  }
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function LabelField({ sw }: { sw: PanelSwitch }) {
  const update = useSwitchUpdate(sw)
  const id = `name-${sw.id}`
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        Label
      </label>
      <CommitInput
        id={id}
        allowEmpty
        value={sw.label}
        placeholder="e.g. Kitchen sockets"
        onCommit={(label) => {
          update({ label }, "label")
        }}
      />
    </div>
  )
}

function TurnsOff({ panel, sw }: FormProps) {
  const update = useSwitchUpdate(sw)
  if (!mapsThings(sw)) return null
  return (
    <Part title="Turns off">
      <ThingsEditor panel={panel} sw={sw} />
      {sw.things.length === 0 && sw.label === "" && (
        <Button
          variant="outline"
          onClick={() => {
            update({ label: SPARE_LABEL })
          }}
        >
          Nothing on it
        </Button>
      )}
    </Part>
  )
}

function SizeAndPlace({ panel, sw }: FormProps) {
  const { run } = useEditor()
  const update = useSwitchUpdate(sw)
  const [open, setOpen] = useState(false)
  const raw = panel.panel.switches.find((m) => m.id === sw.id)
  if (!raw) return null
  return (
    <div className="flex flex-col gap-4 border-t pt-4">
      <Button
        variant="ghost"
        className="-ml-3 self-start"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
        }}
      >
        {open ? "Hide size and place" : "Size and place"}
      </Button>
      {open && (
        <>
          <CodeField panel={panel.panel} sw={raw} update={update} />
          <TypeField sw={raw} update={update} />
          <WidthAndPosition
            panel={panel.panel}
            sw={raw}
            update={update}
            move={(row, index) => {
              run({
                type: "switch.move",
                panelId: sw.panelId,
                switchId: sw.id,
                row,
                index,
              })
            }}
          />
        </>
      )}
    </div>
  )
}

function SwitchActions({ panel, sw }: FormProps) {
  const { run } = useEditor()
  const { close } = useSelection()
  const openSwitch = useOpenSwitch()
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() => {
          const op = duplicateSwitchOp(panel.panel, sw.id)
          if (op?.type === "switch.add" && run(op)) {
            openSwitch(op.switches[0]?.id ?? sw.id)
          }
        }}
      >
        Duplicate
      </Button>
      <Button
        variant="ghost"
        className="text-destructive"
        onClick={() => {
          const target = { panelId: sw.panelId, switchIds: [sw.id] }
          const undoLabel = `Deleted ${sw.code}`
          if (run({ type: "switch.remove", ...target }, { undoLabel })) close()
        }}
      >
        Delete {sw.code}
      </Button>
    </div>
  )
}

export function SwitchForm({
  sw,
  title: Title,
}: {
  sw: PanelSwitch
  title: ElementType
}) {
  const { index } = useSite()
  const update = useSwitchUpdate(sw)
  const panel = indexPanelOf(index, sw)
  if (!panel) return null
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 pr-10">
        <Title className="text-4xl leading-tight font-semibold tracking-tight tabular-nums">
          {sw.code}
        </Title>
        <p>{positionSentence(panel, sw, index.panels.length)}</p>
      </div>
      <LabelField sw={sw} />
      <TurnsOff panel={panel} sw={sw} />
      <PanelRelation sw={sw} />
      <RatingField sw={sw} update={update} />
      <SizeAndPlace panel={panel} sw={sw} />
      <SwitchActions panel={panel} sw={sw} />
    </div>
  )
}
