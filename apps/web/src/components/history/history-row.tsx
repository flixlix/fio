import * as React from "react"
import type { HistoryEntry } from "@workspace/client"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"

import { momentOf, timeOf } from "@/lib/history"

const shortList = 4

function linesOf(entry: HistoryEntry): string[] {
  if (entry.restored) {
    return [`Went back to ${momentOf(entry.restored.createdAt)}`]
  }
  if (entry.kind === "start") {
    return [entry.version === 1 ? "Added this home" : "The history starts here"]
  }
  return entry.changes
}

function whoOf(entry: HistoryEntry, userId: string): string {
  if (!entry.actor) return "Someone who left fio"
  if (entry.actor.id === userId) return "You"
  return entry.actor.name === "" ? "Another member" : entry.actor.name
}

function ChangeList({ lines }: { lines: string[] }) {
  const [all, setAll] = React.useState(false)
  const hidden = lines.length - shortList
  const shown = all || hidden <= 1 ? lines : lines.slice(0, shortList)
  return (
    <>
      <ul className="flex flex-col gap-0.5">
        {shown.map((line, i) => (
          <li key={`${String(i)} ${line}`} className="wrap-anywhere">
            {line}
          </li>
        ))}
      </ul>
      {shown.length < lines.length && (
        <Button
          variant="link"
          className="h-auto self-start p-0"
          onClick={() => {
            setAll(true)
          }}
        >
          Show {hidden} more
        </Button>
      )}
    </>
  )
}

export function HistoryRow({
  entry,
  userId,
  current,
  disabled,
  onGoBack,
}: {
  entry: HistoryEntry
  userId: string
  current: boolean
  disabled: boolean
  onGoBack: () => void
}) {
  const time = timeOf(entry.createdAt)
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          <time dateTime={entry.createdAt}>{time}</time> ·{" "}
          {whoOf(entry, userId)}
        </p>
        <ChangeList lines={linesOf(entry)} />
      </div>
      {current ? (
        <Badge variant="secondary">Now</Badge>
      ) : (
        <Button
          variant="outline"
          disabled={disabled}
          aria-label={`Go back to ${momentOf(entry.createdAt)}`}
          onClick={onGoBack}
        >
          Go back
        </Button>
      )}
    </li>
  )
}
