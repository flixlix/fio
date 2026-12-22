import { RiSparkling2Line } from "@remixicon/react"
import {
  feedsInWords,
  firstUnmapped,
  indexPanelOf,
  joinWords,
  positionSentence,
  roomSwitches,
  searchSite,
  slugify,
} from "@workspace/core"
import type {
  PanelSwitch,
  RoomView,
  SearchResult,
  SiteIndex,
} from "@workspace/core"
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useDeferredValue, useEffect, useMemo } from "react"

import { ListSection } from "@/components/list-section"
import { portDevice, portTitle } from "@/lib/ports"
import { LIST_ROW } from "@/components/list-row"
import { Chevron, ItemRow } from "@/components/switch-rows"
import { countOf, track } from "@/lib/analytics"
import { StartMapping } from "@/components/switch-edit/start-mapping"
import { useSite } from "@/lib/site-context"
import { sharedRoom } from "@/lib/things"

const wholeRoom = { whole: true } as const
const SEARCH_SETTLE_MS = 1500
const ASK_LINK = cn(
  buttonVariants({ variant: "outline", size: "lg" }),
  "h-12 justify-start rounded-2xl border-dashed"
)

function placeOf(index: SiteIndex, sw: PanelSwitch) {
  const panel = indexPanelOf(index, sw)
  if (!panel) return ""
  return positionSentence(panel, sw, index.panels.length).slice(0, -1)
}

function hitThings({ item, hits }: SearchResult) {
  if (item.type !== "sw") return []
  return item.sw.things.filter((thing) =>
    hits.some((hit) => hit.roomId === thing.roomId && hit.name === thing.name)
  )
}

function ResultRow({ result }: { result: SearchResult }) {
  const { index } = useSite()
  const matched = useMemo(() => hitThings(result), [result])
  const things = useMemo(() => matched.map((thing) => thing.id), [matched])
  const { item } = result
  if (item.type === "port") {
    return (
      <ItemRow
        itemKey={item.key}
        code={`P${item.n}`}
        tone="port"
        title={portTitle(item.port, item.n)}
        detail={portDevice(item.port)}
      />
    )
  }
  const place = placeOf(index, item.sw)
  const room = sharedRoom(matched)
  return (
    <ItemRow
      itemKey={item.key}
      code={item.sw.code}
      tone={item.sw.type}
      title={
        joinWords(matched.map((thing) => thing.name)) ||
        feedsInWords(item.sw) ||
        item.sw.code
      }
      detail={room === "" ? place : `${room} · ${place}`}
      things={things}
    />
  )
}

function RoomRow({ room }: { room: RoomView }) {
  const { siteId } = useSite()
  const params = useMemo(
    () => ({ siteId, room: room.slug }),
    [siteId, room.slug]
  )
  return (
    <li>
      <Link
        to="/s/$siteId/r/$room"
        params={params}
        search={wholeRoom}
        className={LIST_ROW}
      >
        <span className="min-w-0 flex-1">
          The whole {room.name.toLowerCase()}
        </span>
        <Chevron />
      </Link>
    </li>
  )
}

function useSearchOutcome(query: string, found: number) {
  useEffect(() => {
    const timer = globalThis.setTimeout(() => {
      if (query.trim() === "") return
      track("Searched", { results: countOf(found) })
    }, SEARCH_SETTLE_MS)
    return () => {
      globalThis.clearTimeout(timer)
    }
  }, [query, found])
}

function NoMatch({ query }: { query: string }) {
  const { index, canEdit } = useSite()
  const unmapped = canEdit && firstUnmapped(index.site) !== null
  return (
    <div className="flex flex-col items-start gap-3 py-4">
      <p>
        {unmapped
          ? `“${query}” isn’t written down yet. Switch breakers off one at a time until it goes dark.`
          : `Nothing matches “${query}”. Try a room name or a switch code.`}
      </p>
      <StartMapping />
    </div>
  )
}

export function Results({ query }: { query: string }) {
  const { index, params } = useSite()
  const deferred = useDeferredValue(query)
  const results = useMemo(() => searchSite(index, deferred), [index, deferred])
  const room = index.roomBySlug.get(slugify(deferred))
  useSearchOutcome(deferred, results.length)
  const askSearch = useMemo(() => ({ q: query }), [query])
  return (
    <section
      aria-live="polite"
      aria-label="Results"
      className="flex flex-col gap-4"
    >
      {results.length > 0 ? (
        <ListSection
          title={results.length === 1 ? "1 match" : `${results.length} matches`}
        >
          {room && roomSwitches(index, room.id).length > 1 && (
            <RoomRow room={room} />
          )}
          {results.map((result) => (
            <ResultRow key={result.item.key} result={result} />
          ))}
        </ListSection>
      ) : (
        <NoMatch query={query} />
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
