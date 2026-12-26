import { newFloor } from "@workspace/core"
import type { Op } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"

import { useEditor } from "@/lib/editor"

import { CommitInput } from "./fields"
import { splitList } from "./fields-text"
import { QuietAdd } from "./quiet-add"
import { FloorRow } from "./site-settings-floor"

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

export function SiteSettings() {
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

      <section aria-labelledby="floors-heading">
        <h3 id="floors-heading" className="mb-3 font-medium">
          Rooms and floors
        </h3>
        {site.floors.length > 0 && (
          <ul className="divide-y border-y">
            {site.floors.map((floor, index) => (
              <FloorRow
                key={floor.id}
                floor={floor}
                index={index}
                count={site.floors.length}
              />
            ))}
          </ul>
        )}

        <div
          data-empty={site.floors.length === 0}
          className="group/add flex flex-wrap items-start gap-1.5 pt-3 sm:-ml-2.5"
        >
          <QuietAdd
            label="Add floors"
            placeholder="Add a floor"
            onSubmit={addFloors}
          />
          {presets.map((p) => (
            <Button
              key={p}
              variant="secondary"
              className="hidden font-normal group-focus-within/add:inline-flex group-data-[empty=true]/add:inline-flex max-sm:h-9"
              onMouseDown={(event) => {
                event.preventDefault()
              }}
              onClick={() => {
                addFloors(p)
              }}
            >
              {p}
            </Button>
          ))}
        </div>
      </section>
    </div>
  )
}
