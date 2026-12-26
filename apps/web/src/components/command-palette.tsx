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
import type { CodeTone } from "@/components/code-tone"
import { KindIcon } from "@/components/kind-icon"
import { normalizeText } from "@workspace/core"
import type { SiteIndex, ThingKind } from "@workspace/core"
import { useSelection } from "@/lib/selection"
import { useSite } from "@/lib/site-context"

type Option = {
  value: string
  target: string
  label: string
  code: string
  tone: CodeTone
  kind: ThingKind | null
  keywords: string[]
}

function matchAll(item: { label: string; keywords?: string[] }, query: string) {
  const text = normalizeText([item.label, ...(item.keywords ?? [])].join(" "))
  return normalizeText(query)
    .split(/\s+/u)
    .filter((token) => token !== "")
    .every((token) => text.includes(token))
}

function thingOptions(index: SiteIndex): Option[] {
  return index.entries.map((e, i) => ({
    value: `thing:${i}`,
    target: e.sw.key,
    label: `${e.room} · ${e.name}`,
    code: e.sw.code,
    tone: "breaker",
    kind: e.kind,
    keywords: [e.room, e.name, e.sw.code, e.haystack],
  }))
}

function switchOptions(index: SiteIndex): Option[] {
  return index.switches.map((m) => ({
    value: `item:${m.key}`,
    target: m.key,
    label: m.label,
    code: m.code,
    tone: m.type,
    kind: null,
    keywords: [m.code, m.label, m.rating, m.type],
  }))
}

function roomOptions(index: SiteIndex): Option[] {
  return index.rooms.map((r) => ({
    value: `room:${r.slug}`,
    target: r.slug,
    label: r.name,
    code: "",
    tone: "other",
    kind: null,
    keywords: [r.name, r.floor],
  }))
}

function OptionGroup({
  heading,
  options,
}: {
  heading: string
  options: Option[]
}) {
  return (
    <CommandGroup heading={heading}>
      {options.map((o) => (
        <CommandItem key={o.value} value={o.value} keywords={o.keywords}>
          {o.kind === null ? null : (
            <KindIcon kind={o.kind} className="text-muted-foreground" />
          )}
          {o.code === "" ? (
            <RiHome4Line className="text-muted-foreground" />
          ) : null}
          <span className="flex-1 truncate">{o.label}</span>
          {o.code === "" ? null : (
            <CodeBadge code={o.code} tone={o.tone} size="sm" />
          )}
        </CommandItem>
      ))}
    </CommandGroup>
  )
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { params, index } = useSite()
  const { open: openItem } = useSelection()
  const navigate = useNavigate()
  const groups = useMemo(
    () => ({
      things: thingOptions(index),
      switches: switchOptions(index),
      rooms: roomOptions(index),
    }),
    [index]
  )

  const run = (value: string) => {
    onOpenChange(false)
    const all = [...groups.things, ...groups.switches]
    const picked = all.find((o) => o.value === value)
    if (picked) {
      openItem(picked.target)
      return
    }
    const room = groups.rooms.find((o) => o.value === value)
    if (!room) return
    void navigate({
      to: "/s/$siteId/r/$room",
      params: { ...params, room: room.target },
    })
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search this home"
      description="Find a switch, room, light or socket"
      className="sm:max-w-xl"
    >
      <Command onAction={run} filter={matchAll}>
        <CommandInput placeholder="Bathroom light, F7…" />
        <CommandEmpty>Nothing matches.</CommandEmpty>
        <CommandList className="max-h-[min(60svh,28rem)]">
          <OptionGroup
            heading="Lights, sockets and appliances"
            options={groups.things}
          />
          <OptionGroup heading="Panel" options={groups.switches} />
          <OptionGroup heading="Rooms" options={groups.rooms} />
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
