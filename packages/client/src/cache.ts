import {
  opsSchema,
  parseSite,
  readStoredJson,
  summaryListSchema,
  upgradeOps,
} from "@workspace/core"
import type { Site, SiteSummary, StorageLike } from "@workspace/core"
import { z } from "zod"
import type { OpsRequest } from "./api"

export type OutboxEntry =
  | { kind: "ops"; siteId: string; request: OpsRequest }
  | { kind: "replace"; site: Site }

const entrySchema = z.union([
  z.object({
    kind: z.literal("ops"),
    siteId: z.string(),
    request: z.object({
      baseVersion: z.number().int(),
      ops: z.preprocess(upgradeOps, opsSchema),
      clientMutationId: z.string(),
    }),
  }),
  z.object({ kind: z.literal("replace"), site: z.unknown() }),
])

function toEntry(value: z.infer<typeof entrySchema>): OutboxEntry | null {
  try {
    if (value.kind === "replace") {
      return { kind: "replace", site: parseSite(value.site) }
    }
    return { kind: "ops", siteId: value.siteId, request: value.request }
  } catch {
    return null
  }
}

export function createLocalCache(storage: StorageLike, prefix = "fio:remote") {
  const siteKey = (id: string) => `${prefix}:site:${id}`
  const listKey = `${prefix}:sites`
  const outboxKey = `${prefix}:outbox`
  return {
    readSite: (id: string): Site | null => {
      const value = readStoredJson(storage, siteKey(id))
      if (value === null) return null
      try {
        return parseSite(value)
      } catch {
        return null
      }
    },
    writeSite: (site: Site) => {
      storage.setItem(siteKey(site.id), JSON.stringify(site))
    },
    removeSite: (id: string) => {
      storage.removeItem(siteKey(id))
    },
    readSummaries: (): SiteSummary[] =>
      summaryListSchema.safeParse(readStoredJson(storage, listKey)).data ?? [],
    writeSummaries: (list: SiteSummary[]) => {
      storage.setItem(listKey, JSON.stringify(list))
    },
    readOutbox: (): OutboxEntry[] => {
      const parsed = z
        .array(entrySchema)
        .safeParse(readStoredJson(storage, outboxKey))
      return (parsed.data ?? []).flatMap((value) => toEntry(value) ?? [])
    },
    writeOutbox: (entries: OutboxEntry[]) => {
      storage.setItem(outboxKey, JSON.stringify(entries))
    },
  }
}

export type LocalCache = ReturnType<typeof createLocalCache>
