import { OpError, applyOps } from "@workspace/core"
import type { Site } from "@workspace/core"
import type { OutboxEntry } from "./cache"

export function entrySiteId(entry: OutboxEntry): string {
  return entry.kind === "ops" ? entry.siteId : entry.site.id
}

function applyEntry(site: Site, entry: OutboxEntry): Site {
  if (entrySiteId(entry) !== site.id) return site
  if (entry.kind === "replace") return entry.site
  try {
    return applyOps(site, entry.request.ops)
  } catch (error) {
    if (error instanceof OpError) return site
    throw error
  }
}

export function optimistic(site: Site, entries: OutboxEntry[]): Site {
  let current = site
  for (const entry of entries) current = applyEntry(current, entry)
  return current
}
