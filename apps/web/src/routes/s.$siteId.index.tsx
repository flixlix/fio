import {
  RiArrowRightSLine,
  RiCloseLine,
  RiSearchLine,
  RiSparkling2Line,
} from "@remixicon/react"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { cn } from "@workspace/ui/lib/utils"
import { useDeferredValue, useMemo } from "react"

import { CodeBadge } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { ResultCard } from "@/components/result-card"
import { searchSite } from "@/data/site-search"
import { background } from "@/lib/background"
import { useSite } from "@/lib/site-context"

type FindSearch = { q?: string }

export const Route = createFileRoute("/s/$siteId/")({
  validateSearch: (search: Record<string, unknown>): FindSearch => {
    const { q } = search
    return typeof q === "string" && q !== "" ? { q } : {}
  },
  component: FindPage,
})

const ASK_LINK = cn(
  buttonVariants({ variant: "outline", size: "lg" }),
  "h-12 justify-start rounded-2xl border-dashed"
)

function SearchField({
  query,
  onQuery,
}: {
  query: string
  onQuery: (value: string) => void
}) {
  return (
    <search className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 bg-background px-4 py-2 lg:top-16 lg:mx-0 lg:px-0">
      <InputGroup className="h-14 rounded-2xl bg-muted">
        <InputGroupAddon>
          <RiSearchLine className="size-5" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="What are you working on?"
          placeholder="e.g. bathroom mirror light"
          value={query}
          onChange={(event) => {
            onQuery(event.target.value)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
          }}
          className="text-base [&::-webkit-search-cancel-button]:hidden"
        />
        {query !== "" && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-sm"
              className="size-11"
              aria-label="Clear search"
              onClick={() => {
                onQuery("")
              }}
            >
              <RiCloseLine />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </search>
  )
}

function RoomChips({
  query,
  onQuery,
}: {
  query: string
  onQuery: (value: string) => void
}) {
  const { index } = useSite()
  return (
    <ul
      aria-label="Rooms"
      className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0"
    >
      {index.rooms.map((room) => (
        <li key={room.id} className="shrink-0">
          <Button
            variant={room.name === query ? "default" : "outline"}
            size="lg"
            className="h-11 rounded-full px-4"
            aria-pressed={room.name === query}
            onClick={() => {
              onQuery(room.name === query ? "" : room.name)
            }}
          >
            {room.name}
          </Button>
        </li>
      ))}
    </ul>
  )
}

function Results({ query }: { query: string }) {
  const { index, params } = useSite()
  const deferred = useDeferredValue(query)
  const results = useMemo(() => searchSite(index, deferred), [index, deferred])
  const askSearch = useMemo(() => ({ q: query }), [query])
  return (
    <section aria-live="polite" className="flex flex-col gap-3">
      {results.length > 0 ? (
        results.map((r) => <ResultCard key={r.item.key} result={r} />)
      ) : (
        <p className="py-6 text-muted-foreground">
          Nothing matches “{query}”. Try a room name or a breaker like F4.
        </p>
      )}
      <Link
        to="/s/$siteId/ask"
        params={params}
        search={askSearch}
        className={ASK_LINK}
      >
        <RiSparkling2Line data-icon="inline-start" className="text-primary" />
        <span className="truncate">Ask: “{query}”</span>
      </Link>
    </section>
  )
}

function AllCircuits() {
  const { index } = useSite()
  return (
    <section className="flex flex-col gap-2 pt-2">
      <h2 className="text-sm font-medium text-muted-foreground">
        All circuits
      </h2>
      <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border">
        {index.breakers.map((m) => (
          <li key={m.id}>
            <ItemLink
              itemKey={m.key}
              className="flex min-h-16 items-center gap-3 px-4 py-2 outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <CodeBadge code={m.code} tone="breaker" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{m.label}</span>
                <span className="text-sm text-muted-foreground">
                  {m.points.length} point{m.points.length === 1 ? "" : "s"}
                  {m.rating === "" ? "" : ` · ${m.rating}`}
                </span>
              </span>
              <RiArrowRightSLine className="size-5 text-muted-foreground" />
            </ItemLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

function FindPage() {
  const query = Route.useSearch().q ?? ""
  const navigate = useNavigate({ from: Route.fullPath })

  const setQuery = (value: string) => {
    background(
      navigate({
        search: ({ q: _previous, ...rest }) =>
          value === "" ? rest : { ...rest, q: value },
        replace: true,
        resetScroll: false,
      })
    )
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance lg:text-4xl">
          What are you working on?
        </h1>
        <p className="text-muted-foreground">
          Name a light, socket, room or breaker. We&apos;ll tell you what to
          switch off.
        </p>
      </div>
      <SearchField query={query} onQuery={setQuery} />
      <RoomChips query={query} onQuery={setQuery} />
      {query.trim() === "" ? <AllCircuits /> : <Results query={query} />}
    </div>
  )
}
