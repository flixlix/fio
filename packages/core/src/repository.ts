import { z } from "zod"
import { parseSite } from "./io"
import { applyOps, OpError, type Op } from "./ops"
import type { Site } from "./schema"

export interface SiteSummary {
  id: string
  name: string
  version: number
  updatedAt: string
}

export type RepositoryEvent =
  | { type: "saved"; site: Site }
  | { type: "removed"; siteId: string }

export interface ApplyOpsInput {
  baseVersion: number
  ops: Op[]
  clientMutationId: string
}

export type ApplyOpsResult =
  | { site: Site; version: number }
  | { conflict: { version: number; site: Site; error: string } }

export interface SiteRepository {
  list(): Promise<SiteSummary[]>
  get(id: string): Promise<Site | null>
  save(site: Site): Promise<Site>
  applyOps(siteId: string, input: ApplyOpsInput): Promise<ApplyOpsResult>
  remove(id: string): Promise<void>
  subscribe(listener: (event: RepositoryEvent) => void): () => void
}

export class SiteNotFoundError extends Error {
  constructor(readonly siteId: string) {
    super(`Site ${siteId} not found`)
    this.name = "SiteNotFoundError"
  }
}

export interface RepositoryOptions {
  now?: () => Date
}

interface Store {
  read(id: string): Site | null
  write(site: Site): void
  delete(id: string): void
  summaries(): SiteSummary[]
  seen(siteId: string, clientMutationId: string): boolean
  remember(siteId: string, clientMutationId: string): void
}

const MUTATION_MEMORY = 200

const summaryListSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    version: z.number().int().min(0).default(0),
    updatedAt: z.string(),
  })
)
const stringListSchema = z.array(z.string())

function summary(site: Site): SiteSummary {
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

function createRepository(
  store: Store,
  options: RepositoryOptions
): SiteRepository {
  const now = options.now ?? (() => new Date())
  const listeners = new Set<(event: RepositoryEvent) => void>()
  const emit = (event: RepositoryEvent) => listeners.forEach((l) => l(event))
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
    async list() {
      return store.summaries().sort(byRecent)
    },
    async get(id) {
      return store.read(id)
    },
    async save(site) {
      const current = store.read(site.id)
      return commit(site, Math.max(current?.version ?? 0, site.version) + 1)
    },
    async applyOps(siteId, input) {
      const current = store.read(siteId)
      if (!current) throw new SiteNotFoundError(siteId)
      if (store.seen(siteId, input.clientMutationId))
        return { site: current, version: current.version }
      let next: Site
      try {
        next = applyOps(current, input.ops)
      } catch (error) {
        if (!(error instanceof OpError)) throw error
        return {
          conflict: {
            version: current.version,
            site: current,
            error: error.message,
          },
        }
      }
      const saved = commit(next, current.version + 1)
      store.remember(siteId, input.clientMutationId)
      return { site: saved, version: saved.version }
    },
    async remove(id) {
      store.delete(id)
      emit({ type: "removed", siteId: id })
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function createMemoryRepository(
  initial: Site[] = [],
  options: RepositoryOptions = {}
): SiteRepository {
  const sites = new Map(initial.map((s) => [s.id, structuredClone(s)]))
  const mutations = new Map<string, string[]>()
  return createRepository(
    {
      read: (id) => {
        const site = sites.get(id)
        return site ? structuredClone(site) : null
      },
      write: (site) => void sites.set(site.id, structuredClone(site)),
      delete: (id) => {
        sites.delete(id)
        mutations.delete(id)
      },
      summaries: () => [...sites.values()].map(summary),
      seen: (siteId, id) => mutations.get(siteId)?.includes(id) ?? false,
      remember: (siteId, id) =>
        void mutations.set(
          siteId,
          [...(mutations.get(siteId) ?? []), id].slice(-MUTATION_MEMORY)
        ),
    },
    options
  )
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface LocalStorageRepositoryOptions extends RepositoryOptions {
  storage?: StorageLike
  prefix?: string
}

export function createLocalStorageRepository(
  options: LocalStorageRepositoryOptions = {}
): SiteRepository {
  const storage = options.storage ?? globalThis.localStorage
  const prefix = options.prefix ?? "fio"
  const indexKey = `${prefix}:sites`
  const siteKey = (id: string) => `${prefix}:site:${id}`
  const mutationKey = (id: string) => `${prefix}:mutations:${id}`
  const readJson = (key: string): unknown => {
    try {
      const raw = storage.getItem(key)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }
  const readIndex = (): SiteSummary[] => {
    const value = readJson(indexKey)
    return summaryListSchema.safeParse(value).data ?? []
  }
  const readMutations = (id: string): string[] => {
    const value = readJson(mutationKey(id))
    return stringListSchema.safeParse(value).data ?? []
  }
  return createRepository(
    {
      read: (id) => {
        const value = readJson(siteKey(id))
        if (!value) return null
        try {
          return parseSite(value)
        } catch {
          return null
        }
      },
      write: (site) => {
        storage.setItem(siteKey(site.id), JSON.stringify(site))
        storage.setItem(
          indexKey,
          JSON.stringify([
            ...readIndex().filter((s) => s.id !== site.id),
            summary(site),
          ])
        )
      },
      delete: (id) => {
        storage.removeItem(siteKey(id))
        storage.removeItem(mutationKey(id))
        storage.setItem(
          indexKey,
          JSON.stringify(readIndex().filter((s) => s.id !== id))
        )
      },
      summaries: () => readIndex(),
      seen: (siteId, id) => readMutations(siteId).includes(id),
      remember: (siteId, id) =>
        storage.setItem(
          mutationKey(siteId),
          JSON.stringify([...readMutations(siteId), id].slice(-MUTATION_MEMORY))
        ),
    },
    options
  )
}
