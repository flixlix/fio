import { mapsThings, saysEmpty } from "@workspace/core"
import type { PanelSwitch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useEffect, useRef, useState } from "react"

import { CommitInput } from "@/components/editor/fields"
import { FIELD } from "@/components/switch-edit/field-size"
import { useEditor } from "@/lib/editor"

function LabelInput({
  sw,
  focusOnShow,
  onDone,
}: {
  sw: PanelSwitch
  focusOnShow: boolean
  onDone: () => void
}) {
  const { run } = useEditor()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focusOnShow) box.current?.querySelector("input")?.focus()
  }, [focusOnShow])
  return (
    <div ref={box}>
      <CommitInput
        aria-label={`Label of ${sw.code}`}
        className={FIELD}
        allowEmpty
        placeholder="Written next to it on the panel"
        value={saysEmpty(sw.label) ? "" : sw.label}
        onBlur={onDone}
        onKeyDown={(event) => {
          if (event.key === "Escape") event.preventDefault()
        }}
        onCommit={(label) => {
          run(
            {
              type: "switch.update",
              panelId: sw.panelId,
              switchId: sw.id,
              patch: { label },
            },
            { merge: `label:${sw.id}` }
          )
        }}
      />
    </div>
  )
}

export function LabelSection({ sw }: { sw: PanelSwitch }) {
  const unmapped = mapsThings(sw) && sw.things.length === 0 && sw.label === ""
  const [mode, setMode] = useState(unmapped ? "waiting" : "reading")
  const action = sw.label === "" ? "Add" : "Edit"
  return (
    <section className="flex flex-col gap-2">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Label</h3>
        {mode === "reading" && (
          <Button
            variant="ghost"
            size="lg"
            className="-mr-3 text-primary"
            aria-label={`${action} the label of ${sw.code}`}
            onClick={() => {
              setMode("typing")
            }}
          >
            {action}
          </Button>
        )}
      </div>
      {mode === "reading" ? (
        <p className={sw.label === "" ? "text-muted-foreground" : ""}>
          {sw.label === "" ? "No label" : sw.label}
        </p>
      ) : (
        <LabelInput
          sw={sw}
          focusOnShow={mode === "typing"}
          onDone={() => {
            setMode("reading")
          }}
        />
      )}
    </section>
  )
}
