import { RiArrowLeftLine } from "@remixicon/react"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"
import { FindSearchField } from "@/components/find-search-field"
import { FindStart } from "@/components/find-start"
import { SAFETY, isNeed, needCopy } from "@/lib/find-needs"
import type { Need } from "@/lib/find-needs"
import { useSite } from "@/lib/site-context"
import { Results } from "@/components/find-results"

type FindSearch = { q?: string; need?: Need }

export const Route = createFileRoute("/s/$siteId/")({
  validateSearch: (search: Record<string, unknown>): FindSearch => {
    const { q, need } = search
    return {
      ...(typeof q === "string" && q !== "" ? { q } : {}),
      ...(isNeed(need) ? { need } : {}),
    }
  },
  component: FindPage,
})

function Chips({
  items,
  selected,
  onPick,
  label,
  wrap = false,
}: {
  items: readonly string[]
  selected: string
  onPick: (value: string) => void
  label: string
  wrap?: boolean
}) {
  return (
    <ul
      aria-label={label}
      className={cn(
        "flex gap-2 pb-1",
        wrap
          ? "flex-wrap"
          : "-mx-4 [scrollbar-width:none] overflow-x-auto overscroll-x-contain px-4 lg:mx-0 lg:flex-wrap lg:px-0"
      )}
    >
      {items.map((item) => (
        <li key={item} className="shrink-0">
          <Button
            variant={item === selected ? "default" : "outline"}
            size="lg"
            className="h-11 rounded-full px-4 tabular-nums"
            aria-pressed={item === selected}
            onClick={() => {
              onPick(item === selected ? "" : item)
            }}
          >
            {item}
          </Button>
        </li>
      ))}
    </ul>
  )
}

function Shortcuts({
  need,
  query,
  onQuery,
}: {
  need: Need
  query: string
  onQuery: (value: string) => void
}) {
  const { index } = useSite()
  const rooms = useMemo(() => index.rooms.map((r) => r.name), [index])
  const codes = useMemo(() => index.breakers.map((m) => m.code), [index])
  return need === "code" ? (
    <Chips
      items={codes}
      selected={query}
      onPick={onQuery}
      label="Switches"
      wrap
    />
  ) : (
    <Chips items={rooms} selected={query} onPick={onQuery} label="Rooms" />
  )
}

function Heading({ need }: { need: Need | null }) {
  const { index, params } = useSite()
  if (need === null) {
    return (
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance lg:text-4xl">
          What do you need?
        </h1>
        <p className="text-muted-foreground">
          Search a room, a light, a socket or a switch, or pick one below.
        </p>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <Link
        to="/s/$siteId"
        params={params}
        className="-ml-2 flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <RiArrowLeftLine className="size-4" />
        Start over
      </Link>
      <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance lg:text-4xl">
        {needCopy(need, index).label}
      </h1>
    </div>
  )
}

function FindBody({
  query,
  need,
  onQuery,
}: {
  query: string
  need: Need | null
  onQuery: (value: string) => void
}) {
  if (query.trim() !== "") return <Results query={query} need={need} />
  if (need === null) return <FindStart />
  return <Shortcuts need={need} query={query} onQuery={onQuery} />
}

function FindPage() {
  const { index } = useSite()
  const search = Route.useSearch()
  const query = search.q ?? ""
  const need = search.need ?? null
  const navigate = useNavigate({ from: Route.fullPath })
  const copy = need ? needCopy(need, index) : null

  const setQuery = (value: string) => {
    void navigate({
      search: ({ q: _previous, ...rest }) =>
        value === "" ? rest : { ...rest, q: value },
      replace: true,
      resetScroll: false,
    })
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <Heading need={need} />
      <FindSearchField
        query={query}
        onQuery={setQuery}
        label={copy?.label ?? "Search this site"}
        placeholder={copy?.placeholder ?? "e.g. kitchen, bathroom light"}
        focusKey={need ?? ""}
      />
      <FindBody query={query} need={need} onQuery={setQuery} />
      <p className="pt-2 text-sm text-muted-foreground">{SAFETY}</p>
    </div>
  )
}
