import { newFloor } from "@workspace/core"
import type { Op } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { RiAddLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"

import { CommitInput, QuickAdd } from "./fields"
import { splitList } from "./fields-text"
import { FloorCard } from "./site-editor-floor"

const floorPresets = [
  "Basement",
  "Ground floor",
  "First floor",
  "Second floor",
  "Attic",
  "Outside",
]

function SiteNameField() {
  const { site, run } = useEditor()
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="site-name">Name</FieldLabel>
        <CommitInput
          id="site-name"
          className="h-10 sm:h-9"
          value={site.name}
          onCommit={(name) => {
            run({ type: "site.rename", name }, { merge: "site.name" })
          }}
          placeholder="e.g. Lindenweg 12"
        />
        <FieldDescription>
          Shown at the top of the map and on the printed labels.
        </FieldDescription>
      </Field>
    </FieldGroup>
  )
}

export function SiteEditor() {
  const { site, run } = useEditor()
  const existing = new Set(site.floors.map((f) => f.name.toLowerCase()))
  const presets = floorPresets.filter((p) => !existing.has(p.toLowerCase()))

  const addFloors = (text: string) => {
    const names = splitList(text)
    if (names.length === 0) return false
    return run(
      names.map((name): Op => ({ type: "floor.add", floor: newFloor(name) }))
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <SiteNameField />

      <section className="flex flex-col gap-3" aria-labelledby="floors-heading">
        <div className="flex flex-col gap-1">
          <h2
            id="floors-heading"
            className="font-heading text-base font-medium"
          >
            Floors and rooms
          </h2>
          <p className="text-sm text-muted-foreground">
            Add a floor, then type its rooms separated by commas. You can also
            add rooms later while you fill in the breakers.
          </p>
        </div>

        {site.floors.map((floor, index) => (
          <FloorCard
            key={floor.id}
            floor={floor}
            index={index}
            count={site.floors.length}
          />
        ))}

        <Card size="sm">
          <CardContent className="flex flex-col gap-3">
            <QuickAdd
              label="Add floors"
              placeholder={
                site.floors.length > 0
                  ? "Add a floor"
                  : "e.g. Ground floor, First floor"
              }
              onSubmit={addFloors}
              buttonLabel="Add floor"
            />
            {presets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {presets.map((p) => (
                  <Button
                    key={p}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      addFloors(p)
                    }}
                  >
                    <RiAddLine data-icon="inline-start" />
                    {p}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
