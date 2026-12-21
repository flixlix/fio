import { RiSparkling2Line } from "@remixicon/react"
import { searchSite } from "@workspace/core"
import type { SearchResult, SiteItem } from "@workspace/core"
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useDeferredValue, useEffect, useMemo } from "react"
import { AnswerCard } from "@/components/answer-card"
import { CodeBadge } from "@/components/code-badge"
import { itemTone } from "@/components/code-tone"
import { ItemLink } from "@/components/item-link"
import { ResultCard } from "@/components/result-card"
import { countOf, track } from "@/lib/analytics"
import type { Need } from "@/lib/find-needs"
import { useSite } from "@/lib/site-context"

const ASK_LINK = cn(
  buttonVariants({ variant: "outline", size: "lg" }),
  "h-12 justify-start rounded-2xl border-dashed"
)

function TopAnswer({
  result,
  need,
}: {
  result: SearchResult
  need: Need | null
}) {
  const { item } = result
  if (item.type === "sw" && item.sw.type === "breaker") {
    return <AnswerCard sw={item.sw} result={result} need={need} />
  }
  return <ResultCard result={result} />
}

function itemLabel(item: SiteItem) {
  if (item.type === "port") {
    return item.port && item.port.device !== ""
      ? item.port.device
      : `Patch port ${item.n}`
  }
  return item.sw.label === "" ? item.sw.code : item.sw.label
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
                code={item.type === "port" ? `P${item.n}` : item.sw.code}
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

const SEARCH_SETTLE_MS = 1500

function useSearchOutcome(query: string, found: number, need: Need | null) {
  useEffect(() => {
    const timer = globalThis.setTimeout(() => {
      if (query.trim() === "") return
      track("Searched", { results: countOf(found), need: need ?? "none" })
    }, SEARCH_SETTLE_MS)
    return () => {
      globalThis.clearTimeout(timer)
    }
  }, [query, found, need])
}

export function Results({ query, need }: { query: string; need: Need | null }) {
  const { index, params } = useSite()
  const deferred = useDeferredValue(query)
  const results = useMemo(() => searchSite(index, deferred), [index, deferred])
  useSearchOutcome(deferred, results.length, need)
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
