import { RiHome4Line } from "@remixicon/react"
import { useNavigate } from "@tanstack/react-router"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import { useMemo } from "react"

import { CodeBadge } from "@/components/code-badge"
import { KindIcon } from "@/components/kind-icon"
import { normalize, slugify } from "@/data/site-index"
import { useSelection } from "@/lib/selection"
import { useSite } from "@/lib/site-context"

function matchAll(item: { label: string; keywords?: string[] }, query: string) {
  const text = normalize([item.label, ...(item.keywords ?? [])].join(" "))
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => text.includes(token))
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { siteId, index } = useSite()
  const { open: openItem } = useSelection()
  const navigate = useNavigate()

  const points = useMemo(
    () =>
      index.entries.map((e, i) => ({
        value: `point:${i}`,
        entry: e,
        target: e.module ? e.module.key : (e.port?.key ?? ""),
        code: e.module ? e.module.code : `P${e.port?.n ?? 0}`,
      })),
    [index]
  )

  const run = (value: string) => {
    onOpenChange(false)
    const split = value.indexOf(":")
    const kind = value.slice(0, split)
    const rest = value.slice(split + 1)
    if (kind === "item") openItem(rest)
    if (kind === "point") {
      const point = points.find((p) => p.value === value)
      if (point) openItem(point.target)
    }
    if (kind === "room") {
      void navigate({
        to: "/s/$siteId/rooms",
        params: { siteId },
        search: { room: rest },
      })
    }
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search this site"
      description="Find a breaker, port, room, light or socket"
      className="sm:max-w-xl"
    >
      <Command onAction={run} filter={matchAll}>
        <CommandInput placeholder="Bathroom light, F7, port 5…" />
        <CommandEmpty>Nothing matches.</CommandEmpty>
        <CommandList className="max-h-[min(60svh,28rem)]">
          <CommandGroup heading="Lights, sockets and jacks">
            {points.map(({ value, entry, code }) => (
              <CommandItem
                key={value}
                value={value}
                keywords={[entry.room, entry.name, code, entry.haystack]}
              >
                <KindIcon kind={entry.kind} className="text-muted-foreground" />
                <span className="flex-1 truncate">
                  {entry.room} · {entry.name}
                </span>
                <CodeBadge
                  code={code}
                  tone={entry.module ? "breaker" : "port"}
                  size="sm"
                />
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Panel">
            {index.modules.map((m) => (
              <CommandItem
                key={m.id}
                value={`item:${m.key}`}
                keywords={[m.code, m.label, m.rating, m.type]}
              >
                <CodeBadge code={m.code} tone={m.type} size="sm" />
                <span className="truncate">{m.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Patch ports">
            {index.ports.map((p) => (
              <CommandItem
                key={p.n}
                value={`item:${p.key}`}
                keywords={[`P${p.n}`, `port ${p.n}`, p.room, p.jack, p.device]}
              >
                <CodeBadge code={`P${p.n}`} tone="port" size="sm" />
                <span className="truncate">
                  {p.room} · {p.device || p.jack}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Rooms">
            {index.rooms.map((room) => (
              <CommandItem
                key={room}
                value={`room:${slugify(room)}`}
                keywords={[room]}
              >
                <RiHome4Line className="text-muted-foreground" />
                {room}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
