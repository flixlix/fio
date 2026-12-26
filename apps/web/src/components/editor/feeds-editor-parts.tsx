import { codesInWords, feedLinks } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"

import { useEditor } from "@/lib/editor"

export function FeedsStep({
  active,
  onDone,
}: {
  active: Switch | null
  onDone: () => void
}) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <p aria-live="polite" className="font-medium">
        {active
          ? `Now tap everything that goes off with ${active.code}.`
          : "Tap a switch that turns off others."}
      </p>
      {active && (
        <Button size="sm" onClick={onDone}>
          Done
        </Button>
      )}
    </div>
  )
}

export function RestOfRow({
  panel,
  row,
  active,
  feedable,
}: {
  panel: Panel
  row: number
  active: Switch
  feedable: (sw: Switch) => boolean
}) {
  const { run } = useEditor()
  const rest = panel.switches.filter(
    (sw) => sw.row === row && sw.rcdId === null && feedable(sw)
  )
  if (rest.length < 2) return null
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => {
        run(
          {
            type: "rcd.assign",
            panelId: panel.id,
            rcdId: active.id,
            switchIds: rest.map((sw) => sw.id),
          },
          { undoLabel: `${active.code} now feeds ${codesInWords(rest)}` }
        )
      }}
    >
      {active.code} feeds {codesInWords(rest)}
    </Button>
  )
}

export function FeedsSummary({ onPick }: { onPick: (id: string) => void }) {
  const { site } = useEditor()
  const links = feedLinks(site)
  const switches = site.panels.flatMap((panel) => panel.switches)
  const feeders = switches.flatMap((sw) => {
    const fed = switches.filter((other) => links.get(other.id) === sw.id)
    return fed.length === 0 ? [] : [{ sw, fed }]
  })
  if (feeders.length === 0) return null
  return (
    <ul className="flex flex-col items-start gap-1">
      {feeders.map(({ sw, fed }) => (
        <li key={sw.id}>
          <Button
            variant="ghost"
            className="h-auto justify-start py-1.5 text-left whitespace-normal"
            onClick={() => {
              onPick(sw.id)
            }}
          >
            <span>
              {sw.code}{" "}
              <span className="font-normal text-muted-foreground">
                feeds {codesInWords(fed)}
              </span>
            </span>
          </Button>
        </li>
      ))}
    </ul>
  )
}
