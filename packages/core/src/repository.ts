import { z } from "zod"
import { OpError } from "./op-types"
import type { Op } from "./op-types"
import { applyOps } from "./ops"
import { parseSite } from "./parse"
import type { Site } from "./schema"

export type SiteSummary = {
  id: string
  name: string
  version: number
  updatedAt: string
}

export type RepositoryEvent =
  | { type: "saved"; site: Site }
  | { type: "removed"; siteId: string }

export type ApplyOpsInput = {
  baseVersion: number
  ops: Op[]
  clientMutationId: string
}

export type ApplyOpsResult =
  | { site: Site; version: number }
  | { conflict: { version: number; site: Site; error: string } }

export type SiteRepository = {
  list: () => Promise<SiteSummary[]>
  get: (id: string) => Promise<Site | null>
  save: (site: Site) => Promise<Site>
  applyOps: (siteId: string, input: ApplyOpsInput) => Promise<ApplyOpsResult>
  remove: (id: string) => Promise<void>
  subscribe: (listener: (event: RepositoryEvent) => void) => () => void
}

export class SiteNotFoundError extends Error {
  public readonly siteId: string

  public constructor(siteId: string) {
    super(`Site ${siteId} not found`)
    this.name = "SiteNotFoundError"
    this.siteId = siteId
  }
}

export type RepositoryOptions = {
  now?: () => Date
}

export type SiteStore = {
  read: (id: string) => Site | null
  write: (site: Site) => void
  delete: (id: string) => void
  summaries: () => SiteSummary[]
  seen: (siteId: string, clientMutationId: string) => boolean
  remember: (siteId: string, clientMutationId: string) => void
}

export const MUTATION_MEMORY = 200

export const summaryListSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    version: z.number().int().min(0).default(0),
    updatedAt: z.string(),
  })
)

export function summaryOf(site: Site): SiteSummary {
  return {
    id: site.id,
    name: site.name,
    version: site.version,
    updatedAt: site.updatedAt,
  }
}

function byRecent(a: SiteSummary, b: SiteSummary) {
  return b.updatedAt.localeCompare(a.updatedAt)
}

function tryApply(site: Site, ops: Op[]): Site | string {
  try {
    return applyOps(site, ops)
  } catch (error) {
    if (error instanceof OpError) return error.message
    throw error
  }
}

const tick = Promise.resolve()

export function createRepository(
  store: SiteStore,
  options: RepositoryOptions
): SiteRepository {
  const now = options.now ?? (() => new Date())
  const listeners = new Set<(event: RepositoryEvent) => void>()
  const emit = (event: RepositoryEvent) => {
    for (const listener of listeners) listener(event)
  }
  const commit = (site: Site, version: number) => {
    const saved = parseSite({
      ...structuredClone(site),
      version,
      updatedAt: now().toISOString(),
    })
    store.write(saved)
    emit({ type: "saved", site: structuredClone(saved) })
    return structuredClone(saved)
  }
  return {
    list: async () => {
      await tick
      return store.summaries().toSorted(byRecent)
    },
    get: async (id) => {
      await tick
      return store.read(id)
    },
    save: async (site) => {
      await tick
      const current = store.read(site.id)
      return commit(site, Math.max(current?.version ?? 0, site.version) + 1)
    },
    applyOps: async (siteId, input) => {
      await tick
      const current = store.read(siteId)
      if (!current) throw new SiteNotFoundError(siteId)
      if (store.seen(siteId, input.clientMutationId)) {
        return { site: current, version: current.version }
      }
      const next = tryApply(current, input.ops)
      if (typeof next === "string") {
        return {
          conflict: { version: current.version, site: current, error: next },
        }
      }
      const saved = commit(next, current.version + 1)
      store.remember(siteId, input.clientMutationId)
      return { site: saved, version: saved.version }
    },
    remove: async (id) => {
      await tick
      store.delete(id)
      emit({ type: "removed", siteId: id })
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
