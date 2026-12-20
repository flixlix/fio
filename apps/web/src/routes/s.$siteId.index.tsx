import {
  RiArrowRightSLine,
  RiCloseLine,
  RiSearchLine,
  RiSparkling2Line,
} from "@remixicon/react"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { useDeferredValue, useMemo } from "react"

import { CodeBadge, itemCode, itemTone } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { KindIcon } from "@/components/kind-icon"
import { locationOf, protectsRange, search } from "@/data/site-index"
import type { SearchResult } from "@/data/site-index"
import { useSite } from "@/lib/site-context"

type FindSearch = { q?: string }

export const Route = createFileRoute("/s/$siteId/")({
  validateSearch: (s: Record<string, unknown>): FindSearch => ({
    q: typeof s.q === "string" && s.q ? s.q : undefined,
  }),
  component: FindPage,
})

function FindPage() {
  const { index, siteId } = useSite()
  const { q = "" } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const query = useDeferredValue(q)
  const results = useMemo(() => search(index, query), [index, query])

  const setQuery = (value: string) => {
    void navigate({
      search: (prev) => ({ ...prev, q: value || undefined }),
      replace: true,
      resetScroll: false,
    })
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance lg:text-4xl">
          What are you working on?
        </h1>
        <p className="text-muted-foreground">
          Name a light, socket, room or breaker. We'll tell you what to switch
          off.
        </p>
      </div>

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
            value={q}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur()
            }}
            className="text-base [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                className="size-11"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <RiCloseLine />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </search>

      <ul
        aria-label="Rooms"
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0"
      >
        {index.rooms.map((room) => (
          <li key={room} className="shrink-0">
            <Button
              variant={room === q ? "default" : "outline"}
              size="lg"
              className="h-11 rounded-full px-4"
              aria-pressed={room === q}
              onClick={() => setQuery(room === q ? "" : room)}
            >
              {room}
            </Button>
          </li>
        ))}
      </ul>

      {q.trim() ? (
        <section aria-live="polite" className="flex flex-col gap-3">
          {results.length ? (
            results.map((r) => <ResultCard key={r.item.key} result={r} />)
          ) : (
            <p className="py-6 text-muted-foreground">
              Nothing matches “{q}”. Try a room name or a breaker like F4.
            </p>
          )}
          <Button
            variant="outline"
            size="lg"
            className="h-12 justify-start rounded-2xl border-dashed"
            render={
              <Link to="/s/$siteId/ask" params={{ siteId }} search={{ q }} />
            }
          >
            <RiSparkling2Line
              data-icon="inline-start"
              className="text-primary"
            />
            <span className="truncate">Ask: “{q}”</span>
          </Button>
        </section>
      ) : (
        <AllCircuits />
      )}
    </div>
  )
}

function ResultCard({ result }: { result: SearchResult }) {
  const { index } = useSite()
  const { item, hits } = result

  if (item.type === "port") {
    const p = item.port
    return (
      <ItemLink
        itemKey={item.key}
        className="group rounded-[min(var(--radius-4xl),24px)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Card className="transition-colors group-hover:bg-muted/50">
          <CardHeader className="grid-cols-[auto_1fr] items-center gap-x-4">
            <CodeBadge
              code={itemCode(item)}
              tone="port"
              size="lg"
              className="row-span-2"
            />
            <CardTitle className="text-lg">Patch port {item.n}</CardTitle>
            <CardDescription>
              {p
                ? `${p.device || "Not in use"}${p.poe ? " · PoE" : ""}`
                : "Spare"}
            </CardDescription>
          </CardHeader>
          {hits.length > 0 && (
            <CardContent>
              <HitList
                hits={hits.map((h) => ({
                  kind: h.kind,
                  text: `${h.room} · ${h.name}`,
                }))}
              />
            </CardContent>
          )}
        </Card>
      </ItemLink>
    )
  }

  const m = item.module
  if (m.type !== "breaker") {
    return (
      <ItemLink
        itemKey={item.key}
        className="group rounded-[min(var(--radius-4xl),24px)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Card className="transition-colors group-hover:bg-muted/50">
          <CardHeader className="grid-cols-[auto_1fr] items-center gap-x-4">
            <CodeBadge
              code={m.code}
              tone={itemTone(item)}
              size="lg"
              className="row-span-2"
            />
            <CardTitle className="text-lg">{m.label || m.code}</CardTitle>
            <CardDescription>{locationOf(m)}</CardDescription>
          </CardHeader>
        </Card>
      </ItemLink>
    )
  }

  const others = m.points.filter(
    (p) => !hits.some((h) => h.room === p.room && h.name === p.name)
  )
  return (
    <ItemLink
      itemKey={item.key}
      className="group rounded-[min(var(--radius-4xl),24px)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="transition-colors group-hover:bg-muted/50">
        <CardHeader className="grid-cols-[auto_1fr] items-center gap-x-4">
          <CodeBadge
            code={m.code}
            tone="breaker"
            size="lg"
            className="row-span-2"
          />
          <CardTitle className="text-lg">Switch off {m.code}</CardTitle>
          <CardDescription>
            {[m.label, locationOf(m), m.upstream ? `on ${m.upstream.code}` : ""]
              .filter(Boolean)
              .join(" · ")}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          <HitList
            hits={hits.map((h) => ({
              kind: h.kind,
              text: `${h.room} · ${h.name}`,
            }))}
            strong
          />
          {others.length > 0 && (
            <HitList
              hits={others.slice(0, 4).map((p) => ({
                kind: p.kind,
                text: `${hits.length ? "Also off: " : ""}${p.room} · ${p.name}`,
              }))}
            />
          )}
          {others.length > 4 && (
            <p className="pl-7 text-sm text-muted-foreground">
              +{others.length - 4} more
            </p>
          )}
        </CardContent>
        <CardFooter className="text-sm text-muted-foreground">
          {m.upstream
            ? `Can't find it? ${m.upstream.code} cuts ${protectsRange(m.upstream, index)}. `
            : ""}
          Always check with a voltage tester.
        </CardFooter>
      </Card>
    </ItemLink>
  )
}

function HitList({
  hits,
  strong = false,
}: {
  hits: { kind: Parameters<typeof KindIcon>[0]["kind"]; text: string }[]
  strong?: boolean
}) {
  return (
    <ul className="flex flex-col">
      {hits.map((h) => (
        <li
          key={h.text}
          className={
            strong
              ? "flex min-h-8 items-center gap-2.5 text-base font-medium"
              : "flex min-h-8 items-center gap-2.5 text-sm text-muted-foreground"
          }
        >
          <KindIcon
            kind={h.kind}
            className={
              strong ? "size-4.5 shrink-0 text-primary" : "size-4.5 shrink-0"
            }
          />
          {h.text}
        </li>
      ))}
    </ul>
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
                  {m.rating ? ` · ${m.rating}` : ""}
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
