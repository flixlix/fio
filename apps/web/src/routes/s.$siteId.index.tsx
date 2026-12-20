import { RiArrowLeftLine, RiSparkling2Line } from "@remixicon/react"
import { searchSite } from "@workspace/core"
import type { SearchResult, SiteItem } from "@workspace/core"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useDeferredValue, useMemo } from "react"

import { AnswerCard } from "@/components/answer-card"
import { CodeBadge } from "@/components/code-badge"
import { itemTone } from "@/components/code-tone"
import { FindSearchField } from "@/components/find-search-field"
import { FindStart } from "@/components/find-start"
import { ItemLink } from "@/components/item-link"
import { ResultCard } from "@/components/result-card"
import { isNeed, needCopy } from "@/lib/find-needs"
import type { Need } from "@/lib/find-needs"
import { useSite } from "@/lib/site-context"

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

const SAFETY = "Check with a voltage tester before you touch any wires."

const ASK_LINK = cn(
  buttonVariants({ variant: "outline", size: "lg" }),
  "h-12 justify-start rounded-2xl border-dashed"
)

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

function TopAnswer({
  result,
  need,
}: {
  result: SearchResult
  need: Need | null
}) {
  const { item } = result
  if (item.type === "module" && item.module.type === "breaker") {
    return <AnswerCard module={item.module} result={result} need={need} />
  }
  return <ResultCard result={result} />
}

function itemLabel(item: SiteItem) {
  if (item.type === "port") {
    return item.port && item.port.device !== ""
      ? item.port.device
      : `Patch port ${item.n}`
  }
  return item.module.label === "" ? item.module.code : item.module.label
}

function AlsoFound({ results }: { results: SearchResult[] }) {
  if (results.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">
        Also on this search
      </h2>
      <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border">
        {results.map(({ item }) => (
          <li key={item.key}>
            <ItemLink
              itemKey={item.key}
              className="flex min-h-14 items-center gap-3 px-4 py-2 outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <CodeBadge
                code={item.type === "port" ? `P${item.n}` : item.module.code}
                tone={itemTone(item)}
                size="sm"
              />
              <span className="truncate">{itemLabel(item)}</span>
            </ItemLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Results({ query, need }: { query: string; need: Need | null }) {
  const { index, params } = useSite()
  const deferred = useDeferredValue(query)
  const results = useMemo(() => searchSite(index, deferred), [index, deferred])
  const askSearch = useMemo(() => ({ q: query }), [query])
  const [top, ...rest] = results
  return (
    <section aria-live="polite" className="flex flex-col gap-4">
      {top ? (
        <TopAnswer result={top} need={need} />
      ) : (
        <p className="py-6 text-muted-foreground">
          Nothing matches “{query}”. Try a room name or a switch code.
        </p>
      )}
      <AlsoFound results={rest} />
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
