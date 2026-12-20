import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"

import { CodeBadge } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { KindIcon } from "@/components/kind-icon"
import type { IndexEntry, RoomView } from "@/data/site-index"

function entryTarget(entry: IndexEntry) {
  if (entry.module) return { key: entry.module.key, code: entry.module.code }
  return { key: entry.port?.key ?? "", code: `P${entry.port?.n ?? 0}` }
}

function EntryRow({ entry }: { entry: IndexEntry }) {
  const { key, code } = entryTarget(entry)
  const device = entry.port?.device ?? ""
  return (
    <li>
      <ItemLink
        itemKey={key}
        className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-1 text-sm outline-none hover:bg-muted focus-visible:bg-muted"
      >
        <KindIcon
          kind={entry.kind}
          className="size-4.5 shrink-0 text-muted-foreground"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{entry.name}</span>
          {device !== "" && (
            <span className="truncate text-xs text-muted-foreground">
              {device}
              {entry.port?.poe === true ? " · PoE" : ""}
            </span>
          )}
        </span>
        <CodeBadge
          code={code}
          tone={entry.module ? "breaker" : "port"}
          size="sm"
        />
      </ItemLink>
    </li>
  )
}

export function RoomCard({
  room,
  entries,
  highlighted,
}: {
  room: RoomView
  entries: IndexEntry[]
  highlighted: boolean
}) {
  return (
    <Card
      id={`room-${room.slug}`}
      size="sm"
      className={cn("scroll-mt-40", highlighted && "ring-3 ring-primary/50")}
    >
      <CardHeader>
        <CardTitle>{room.name}</CardTitle>
      </CardHeader>
      <CardContent className="px-2">
        <ul className="flex flex-col">
          {entries.map((e) => (
            <EntryRow
              key={`${e.kind}-${e.name}-${e.module?.key ?? e.port?.key ?? ""}`}
              entry={e}
            />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
