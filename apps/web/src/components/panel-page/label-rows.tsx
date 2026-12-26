import { isLabelChanged, limits } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Input } from "@workspace/ui/components/input"
import { useId } from "react"
import type { KeyboardEvent } from "react"

import type { LabelDraft } from "@/lib/label-draft"

function goToNextField(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return
  event.preventDefault()
  const list = event.currentTarget.closest("fieldset")
  const fields = [...(list?.querySelectorAll("input") ?? [])]
  fields[fields.indexOf(event.currentTarget) + 1]?.focus()
}

function LabelField({ sw, draft }: { sw: Switch; draft: LabelDraft }) {
  const id = useId()
  const wasId = `${id}-was`
  const showsOld = isLabelChanged(draft.edits, sw) && sw.label !== ""
  return (
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-2">
      <label htmlFor={id} className="font-semibold tabular-nums">
        <span className="sr-only">Label of </span>
        {sw.code}
      </label>
      <Input
        id={id}
        className="h-10"
        value={draft.edits[sw.id] ?? sw.label}
        placeholder="No label"
        maxLength={limits.text}
        autoComplete="off"
        enterKeyHint="next"
        {...(showsOld && { "aria-describedby": wasId })}
        onKeyDown={goToNextField}
        onChange={(event) => {
          draft.type(sw.id, event.target.value)
        }}
      />
      {showsOld && (
        <p id={wasId} className="col-start-2 px-2.5 pt-1 text-muted-foreground">
          <span className="sr-only">Was </span>
          {sw.label}
        </p>
      )}
    </li>
  )
}

function rowsOf(panel: Panel) {
  return Array.from({ length: panel.rowCount }, (_, i) => ({
    row: i + 1,
    switches: panel.switches.filter((sw) => sw.row === i + 1),
  })).filter(({ switches }) => switches.length > 0)
}

export function LabelRows({ draft }: { draft: LabelDraft }) {
  const { panels } = draft.site
  return (
    <fieldset
      disabled={draft.translating}
      className="flex min-w-0 flex-col gap-6"
    >
      <legend className="sr-only">Labels</legend>
      {panels.flatMap((panel) =>
        rowsOf(panel).map(({ row, switches }) => (
          <section key={`${panel.id} ${row}`} className="flex flex-col gap-2">
            <h3 className="font-medium text-muted-foreground">
              {panels.length > 1 ? `${panel.name}, row ${row}` : `Row ${row}`}
            </h3>
            <ul className="flex flex-col gap-2">
              {switches.map((sw) => (
                <LabelField key={sw.id} sw={sw} draft={draft} />
              ))}
            </ul>
          </section>
        ))
      )}
    </fieldset>
  )
}
