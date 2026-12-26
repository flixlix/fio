import { parseSite } from "@workspace/core"
import type { RepositoryEvent, Site } from "@workspace/core"
import { z } from "zod"
import type { LocalCache } from "./cache"
import { OfflineError } from "./errors"
import { entrySiteId } from "./optimistic"
import { expectOk } from "./response"

const pointSchema = z.object({
  version: z.number().int(),
  createdAt: z.string(),
})

const actorSchema = z.object({ id: z.string(), name: z.string() })

const entrySchema = pointSchema.extend({
  kind: z.enum(["start", "change", "restore"]),
  actor: actorSchema.nullable(),
  changes: z.array(z.string()),
  restored: pointSchema.nullable(),
})

const pageSchema = z.object({
  entries: z.array(entrySchema),
  next: z.number().int().nullable(),
})

export type HistoryPage = z.infer<typeof pageSchema>
export type HistoryEntry = z.infer<typeof entrySchema>

type Call = (path: string, init?: RequestInit) => Promise<Response>

export function historyCalls(call: Call) {
  return {
    history: async (
      siteId: string,
      before: number | null
    ): Promise<HistoryPage> => {
      const query = before === null ? "" : `?before=${String(before)}`
      const path = `/sites/${encodeURIComponent(siteId)}/history${query}`
      const response = await expectOk(await call(path))
      return pageSchema.parse(await response.json())
    },
    restoreSite: async (siteId: string, version: number): Promise<Site> => {
      const path = `/sites/${encodeURIComponent(siteId)}/restore`
      const body = JSON.stringify({ version })
      const response = await expectOk(
        await call(path, { method: "POST", body })
      )
      return parseSite(await response.json())
    },
  }
}

export type SiteHistory = {
  history: (siteId: string, before: number | null) => Promise<HistoryPage>
  restore: (siteId: string, version: number) => Promise<Site>
}

export function createSiteHistory(sync: {
  api: ReturnType<typeof historyCalls>
  cache: LocalCache
  emit: (event: RepositoryEvent) => void
  flush: () => Promise<void>
}): SiteHistory {
  return {
    history: async (siteId, before) => {
      await sync.flush()
      const page = await sync.api.history(siteId, before)
      return page
    },
    restore: async (siteId, version) => {
      await sync.flush()
      const outbox = sync.cache.readOutbox()
      if (outbox.some((entry) => entrySiteId(entry) === siteId)) {
        throw new OfflineError("Earlier edits are still waiting")
      }
      const site = await sync.api.restoreSite(siteId, version)
      sync.cache.writeSite(site)
      sync.emit({ type: "saved", site, restored: true })
      return site
    },
  }
}
