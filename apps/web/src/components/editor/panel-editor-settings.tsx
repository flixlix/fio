import type { Panel } from "@workspace/core"
import {
  letterChoices,
  letterOnCodes,
  letterOps,
  limits,
} from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { RiDeleteBinLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { CommitInput, Stepper } from "./fields"
import { LetterPicker } from "./letter-picker"
import { RoomPicker } from "./room-picker"

function NameAndRoom({ panel }: { panel: Panel }) {
  const { run } = useEditor()
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="panel-name">Panel name</FieldLabel>
        <CommitInput
          id="panel-name"
          value={panel.name}
          onCommit={(name) => {
            run(
              { type: "panel.update", panelId: panel.id, patch: { name } },
              { merge: `panel-name:${panel.id}` }
            )
          }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="panel-room">Where it is</FieldLabel>
        <RoomPicker
          id="panel-room"
          value={panel.roomId}
          onChange={(roomId) => {
            run({ type: "panel.update", panelId: panel.id, patch: { roomId } })
          }}
        />
      </Field>
    </div>
  )
}

function Letter({ panel }: { panel: Panel }) {
  const { site, run } = useEditor()
  const letter = letterOnCodes(panel)
  if (letter === null) return null
  return (
    <LetterPicker
      id="panel-letter"
      value={letter}
      choices={letterChoices(site.panels, panel)}
      onChange={(next) => {
        run(letterOps(panel, next), {
          undoLabel: `Codes start with ${next} now. Labels you printed need printing again`,
        })
      }}
    />
  )
}

export function PanelSettings({
  panel,
  onDeleted,
}: {
  panel: Panel
  onDeleted: () => void
}) {
  const { site, run } = useEditor()
  return (
    <Card size="sm">
      <CardContent>
        <FieldGroup>
          <NameAndRoom panel={panel} />
          <Letter panel={panel} />
          <Field orientation="horizontal">
            <FieldLabel>Slots per row</FieldLabel>
            <Stepper
              label="Slots"
              value={panel.slotsPerRow}
              min={limits.minSlotsPerRow}
              max={limits.maxSlotsPerRow}
              onChange={(slotsPerRow) => {
                run(
                  {
                    type: "panel.update",
                    panelId: panel.id,
                    patch: { slotsPerRow },
                  },
                  { merge: `panel-slots:${panel.id}` }
                )
              }}
            />
          </Field>
          {site.panels.length > 1 && (
            <Button
              variant="destructive"
              className="self-start"
              onClick={() => {
                run(
                  { type: "panel.remove", panelId: panel.id },
                  { undoLabel: `Deleted ${panel.name}` }
                )
                onDeleted()
              }}
            >
              <RiDeleteBinLine data-icon="inline-start" />
              Delete this panel
            </Button>
          )}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
