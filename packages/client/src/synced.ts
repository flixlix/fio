import { SiteNotFoundError } from "@workspace/core"
import type {
  ApplyOpsInput,
  ApplyOpsResult,
  Op,
  RepositoryEvent,
  Site,
  SiteRepository,
  SiteSummary,
} from "@workspace/core"
import type { ApiClient } from "./api"
import type { LocalCache, OutboxEntry } from "./cache"
import { OfflineError } from "./errors"
import { flushOutbox } from "./flush"
import type { SyncConflict } from "./flush"
import { entrySiteId, optimistic } from "./optimistic"

export type { SyncConflict } from "./flush"

export type SyncedRepository = SiteRepository & {
  push: (siteId: string, ops: Op[]) => Promise<ApplyOpsResult>
  onConflict: (listener: (conflict: SyncConflict) => void) => () => void
  flush: () => Promise<void>
  pending: () => number
  leave: (siteId: string, userId: string) => Promise<void>
}

export type SyncedOptions = {
  api: ApiClient
  cache: LocalCache
  newId?: () => string
}

type Sync = {
  api: ApiClient
  cache: LocalCache
  emit: (event: RepositoryEvent) => void
  conflict: (conflict: SyncConflict) => void
  waiting: Set<string>
  outcomes: Map<string, ApplyOpsResult>
  flush: () => Promise<void>
}

function localView(sync: Sync, siteId: string): Site | null {
  const cached = sync.cache.readSite(siteId)
  return cached ? optimistic(cached, sync.cache.readOutbox()) : null
}

async function enqueue(sync: Sync, entry: OutboxEntry): Promise<void> {
  sync.cache.writeOutbox([...sync.cache.readOutbox(), entry])
  const view = localView(sync, entrySiteId(entry))
  if (view) sync.emit({ type: "saved", site: view })
  await sync.flush()
}

async function applyInput(
  sync: Sync,
  siteId: string,
  input: ApplyOpsInput
): Promise<ApplyOpsResult> {
  sync.waiting.add(input.clientMutationId)
  try {
    await enqueue(sync, { kind: "ops", siteId, request: input })
  } finally {
    sync.waiting.delete(input.clientMutationId)
  }
  const outcome = sync.outcomes.get(input.clientMutationId)
  sync.outcomes.delete(input.clientMutationId)
  if (outcome) return outcome
  const view = localView(sync, siteId)
  if (!view) throw new SiteNotFoundError(siteId)
  return { site: view, version: view.version }
}

async function listSites(sync: Sync): Promise<SiteSummary[]> {
  try {
    const remote = await sync.api.listSites()
    const summaries = remote.map((s) => ({
      id: s.id,
      name: s.name,
      version: s.version,
      updatedAt: s.updatedAt,
      role: s.role,
    }))
    sync.cache.writeSummaries(summaries)
    return summaries
  } catch (error) {
    if (error instanceof OfflineError) return sync.cache.readSummaries()
    throw error
  }
}

async function getSite(sync: Sync, id: string): Promise<Site | null> {
  try {
    const site = await sync.api.getSite(id)
    if (site) sync.cache.writeSite(site)
    else sync.cache.removeSite(id)
  } catch (error) {
    if (!(error instanceof OfflineError)) throw error
  }
  return localView(sync, id)
}

async function saveSite(sync: Sync, site: Site): Promise<Site> {
  const { cache } = sync
  if (!cache.readSite(site.id)) cache.writeSite(site)
  cache.writeOutbox(
    cache
      .readOutbox()
      .filter((entry) => entry.kind !== "replace" || entry.site.id !== site.id)
  )
  const others = cache.readSummaries().filter((s) => s.id !== site.id)
  const summary = {
    id: site.id,
    name: site.name,
    version: site.version,
    updatedAt: site.updatedAt,
  }
  cache.writeSummaries([...others, summary])
  await enqueue(sync, { kind: "replace", site })
  return localView(sync, site.id) ?? site
}

function forgetSite({ cache, emit }: Sync, id: string): void {
  cache.removeSite(id)
  cache.writeSummaries(cache.readSummaries().filter((s) => s.id !== id))
  cache.writeOutbox(cache.readOutbox().filter((e) => entrySiteId(e) !== id))
  emit({ type: "removed", siteId: id })
}

function createState(options: SyncedOptions) {
  const listeners = new Set<(event: RepositoryEvent) => void>()
  const conflictListeners = new Set<(conflict: SyncConflict) => void>()
  let running: Promise<void> | null = null
  const sync: Sync = {
    api: options.api,
    cache: options.cache,
    outcomes: new Map(),
    waiting: new Set(),
    conflict: (conflict) => {
      for (const listener of conflictListeners) listener(conflict)
    },
    emit: (event) => {
      for (const listener of listeners) listener(event)
    },
    flush: async () => {
      running ??= flushOutbox(sync)
      try {
        await running
      } finally {
        running = null
      }
    },
  }
  return { sync, listeners, conflictListeners }
}

export function createSyncedRepository(
  options: SyncedOptions
): SyncedRepository {
  const newId = options.newId ?? (() => crypto.randomUUID())
  const { sync, listeners, conflictListeners } = createState(options)
  return {
    list: async () => {
      const sites = await listSites(sync)
      return sites
    },
    get: async (id) => {
      const site = await getSite(sync, id)
      return site
    },
    save: async (site) => {
      const saved = await saveSite(sync, site)
      return saved
    },
    applyOps: async (siteId, input) => {
      const result = await applyInput(sync, siteId, input)
      return result
    },
    push: async (siteId, ops) => {
      const baseVersion = localView(sync, siteId)?.version ?? 0
      const clientMutationId = newId()
      const result = await applyInput(sync, siteId, {
        baseVersion,
        ops,
        clientMutationId,
      })
      return result
    },
    flush: sync.flush,
    pending: () => sync.cache.readOutbox().length,
    remove: async (id) => {
      await sync.api.deleteSite(id)
      forgetSite(sync, id)
    },
    leave: async (siteId, userId) => {
      await sync.api.removeMember(siteId, userId)
      forgetSite(sync, siteId)
    },
    onConflict: (listener) => {
      conflictListeners.add(listener)
      return () => {
        conflictListeners.delete(listener)
      }
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
