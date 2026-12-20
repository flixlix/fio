import { parseSite } from "./io"
import type { Site } from "./schema"

export interface SiteSummary {
  id: string
  name: string
  updatedAt: string
}

export type RepositoryEvent =
  | { type: "saved"; site: Site }
  | { type: "removed"; siteId: string }

export interface SiteRepository {
  list(): Promise<SiteSummary[]>
  get(id: string): Promise<Site | null>
  save(site: Site): Promise<Site>
  remove(id: string): Promise<void>
  subscribe(listener: (event: RepositoryEvent) => void): () => void
}

function summary(site: Site): SiteSummary {
  return { id: site.id, name: site.name, updatedAt: site.updatedAt }
}

function byRecent(a: SiteSummary, b: SiteSummary) {
  return b.updatedAt.localeCompare(a.updatedAt)
}

function stamp(site: Site, now: () => Date): Site {
  return parseSite({ ...structuredClone(site), updatedAt: now().toISOString() })
}

export interface RepositoryOptions {
  now?: () => Date
}

export function createMemoryRepository(
  initial: Site[] = [],
  options: RepositoryOptions = {}
): SiteRepository {
  const now = options.now ?? (() => new Date())
  const sites = new Map(initial.map((s) => [s.id, structuredClone(s)]))
  const listeners = new Set<(event: RepositoryEvent) => void>()
  const emit = (event: RepositoryEvent) => listeners.forEach((l) => l(event))
  return {
    async list() {
      return [...sites.values()].map(summary).sort(byRecent)
    },
    async get(id) {
      const site = sites.get(id)
      return site ? structuredClone(site) : null
    },
    async save(site) {
      const saved = stamp(site, now)
      sites.set(saved.id, saved)
      emit({ type: "saved", site: structuredClone(saved) })
      return structuredClone(saved)
    },
    async remove(id) {
      if (sites.delete(id)) emit({ type: "removed", siteId: id })
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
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
  const now = options.now ?? (() => new Date())
  const storage = options.storage ?? globalThis.localStorage
  const prefix = options.prefix ?? "fio"
  const indexKey = `${prefix}:sites`
  const siteKey = (id: string) => `${prefix}:site:${id}`
  const listeners = new Set<(event: RepositoryEvent) => void>()
  const emit = (event: RepositoryEvent) => listeners.forEach((l) => l(event))

  const readIndex = (): SiteSummary[] => {
    try {
      const raw = storage.getItem(indexKey)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? (parsed as SiteSummary[]) : []
    } catch {
      return []
    }
  }
  const writeIndex = (list: SiteSummary[]) =>
    storage.setItem(indexKey, JSON.stringify(list))

  return {
    async list() {
      return readIndex().sort(byRecent)
    },
    async get(id) {
      const raw = storage.getItem(siteKey(id))
      if (!raw) return null
      try {
        return parseSite(JSON.parse(raw))
      } catch {
        return null
      }
    },
    async save(site) {
      const saved = stamp(site, now)
      storage.setItem(siteKey(saved.id), JSON.stringify(saved))
      writeIndex([
        ...readIndex().filter((s) => s.id !== saved.id),
        summary(saved),
      ])
      emit({ type: "saved", site: structuredClone(saved) })
      return saved
    },
    async remove(id) {
      storage.removeItem(siteKey(id))
      writeIndex(readIndex().filter((s) => s.id !== id))
      emit({ type: "removed", siteId: id })
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
