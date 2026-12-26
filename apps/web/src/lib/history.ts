import * as React from "react"
import type { HistoryEntry, HistoryPage } from "@workspace/client"

import { track } from "@/lib/analytics"
import { remoteRepository } from "@/lib/repository"

const dayMs = 86_400_000

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
})
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
})
const oldDayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
})

export function timeOf(iso: string): string {
  return timeFormat.format(new Date(iso))
}

function dayOf(iso: string, now = new Date()): string {
  const date = new Date(iso)
  if (date.toDateString() === now.toDateString()) return "Today"
  const yesterday = new Date(now.getTime() - dayMs)
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday"
  return date.getFullYear() === now.getFullYear()
    ? dayFormat.format(date)
    : oldDayFormat.format(date)
}

export function momentOf(iso: string): string {
  const day = dayOf(iso)
  const lower = day === "Today" || day === "Yesterday" ? day.toLowerCase() : day
  return `${lower}, ${timeOf(iso)}`
}

export function byDay(
  entries: readonly HistoryEntry[]
): { day: string; entries: HistoryEntry[] }[] {
  const days: { day: string; entries: HistoryEntry[] }[] = []
  for (const entry of entries) {
    const day = dayOf(entry.createdAt)
    const open = days.at(-1)
    if (open?.day === day) open.entries.push(entry)
    else days.push({ day, entries: [entry] })
  }
  return days
}

export type HistoryState =
  | { status: "loading" }
  | { status: "failed" }
  | ({ status: "ready" } & HistoryPage)

export async function goBackTo(siteId: string, version: number) {
  await remoteRepository().restore(siteId, version)
  track("Site restored", {})
}

async function firstPage(siteId: string): Promise<HistoryState> {
  try {
    const page = await remoteRepository().history(siteId, null)
    return { status: "ready", ...page }
  } catch {
    return { status: "failed" }
  }
}

export function useHistory(siteId: string) {
  const [state, setState] = React.useState<HistoryState>({ status: "loading" })
  const newest = React.useRef(0)
  React.useEffect(() => {
    const load = async () => {
      newest.current += 1
      const request = newest.current
      const next = await firstPage(siteId)
      if (request === newest.current) setState(next)
    }
    void load()
    return remoteRepository().subscribe((event) => {
      if (event.type === "saved" && event.site.id === siteId) void load()
    })
  }, [siteId])
  const loadOlder = async (shown: HistoryPage) => {
    const request = newest.current
    const page = await remoteRepository().history(siteId, shown.next)
    if (request !== newest.current) return
    const entries = [...shown.entries, ...page.entries]
    setState({ status: "ready", entries, next: page.next })
  }
  return { state, loadOlder }
}
