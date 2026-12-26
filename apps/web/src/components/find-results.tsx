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
import type { PanelSwitch, SearchResult, SiteIndex } from "@workspace/core"
import { useDeferredValue, useEffect, useMemo } from "react"

import { ListSection } from "@/components/list-section"
import { RoomLink } from "@/components/room-link"
import { ItemRow } from "@/components/switch-rows"
import { countOf, track } from "@/lib/analytics"
import { StartMapping } from "@/components/switch-edit/start-mapping"
import { useSite } from "@/lib/site-context"
import { sharedRoom } from "@/lib/things"

const SEARCH_SETTLE_MS = 1500

function placeOf(index: SiteIndex, sw: PanelSwitch) {
  const panel = indexPanelOf(index, sw)
  if (!panel) return ""
  return positionSentence(panel, sw, index.panels.length).slice(0, -1)
}

function ResultRow({ result }: { result: SearchResult }) {
  const { index } = useSite()
  const { sw, hits } = result
  const matched = useMemo(
    () =>
      sw.things.filter((thing) =>
        hits.some(
          (hit) => hit.roomId === thing.roomId && hit.name === thing.name
        )
      ),
    [sw, hits]
  )
  const things = useMemo(() => matched.map((thing) => thing.id), [matched])
  const place = placeOf(index, sw)
  const room = sharedRoom(matched)
  return (
    <ItemRow
      itemKey={sw.key}
      code={sw.code}
      tone={sw.type}
      title={
        joinWords(matched.map((thing) => thing.name)) ||
        feedsInWords(sw) ||
        sw.code
      }
      detail={room === "" ? place : `${room} · ${place}`}
      things={things}
    />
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
  const { index } = useSite()
  const deferred = useDeferredValue(query)
  const results = useMemo(() => searchSite(index, deferred), [index, deferred])
  const room = index.roomBySlug.get(slugify(deferred))
  useSearchOutcome(deferred, results.length)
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
            <RoomLink room={room} />
          )}
          {results.map((result) => (
            <ResultRow key={result.sw.key} result={result} />
          ))}
        </ListSection>
      ) : (
        <NoMatch query={query} />
      )}
    </section>
  )
}
