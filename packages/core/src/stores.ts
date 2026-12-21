import { z } from "zod"
import { parseSite } from "./parse"
import {
  MUTATION_MEMORY,
  createRepository,
  summaryListSchema,
  summaryOf,
} from "./repository"
import type {
  RepositoryOptions,
  SiteRepository,
  SiteStore,
  SiteSummary,
} from "./repository"
import type { Site } from "./schema"

const stringListSchema = z.array(z.string())

export function createMemoryRepository(
  initial: Site[] = [],
  options: RepositoryOptions = {}
): SiteRepository {
  const sites = new Map(initial.map((s) => [s.id, structuredClone(s)]))
  const mutations = new Map<string, string[]>()
  const store: SiteStore = {
    read: (id) => {
      const site = sites.get(id)
      return site ? structuredClone(site) : null
    },
    write: (site) => {
      sites.set(site.id, structuredClone(site))
    },
    delete: (id) => {
      sites.delete(id)
      mutations.delete(id)
    },
    summaries: () => [...sites.values()].map((site) => summaryOf(site)),
    seen: (siteId, id) => mutations.get(siteId)?.includes(id) ?? false,
    remember: (siteId, id) => {
      const list = [...(mutations.get(siteId) ?? []), id]
      mutations.set(siteId, list.slice(-MUTATION_MEMORY))
    },
  }
  return createRepository(store, options)
}

export type StorageLike = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export type LocalStorageRepositoryOptions = RepositoryOptions & {
  storage?: StorageLike
  prefix?: string
}

export function readStoredJson(storage: StorageLike, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function readSite(storage: StorageLike, key: string): Site | null {
  const value = readStoredJson(storage, key)
  if (value === null) return null
  try {
    return parseSite(value)
  } catch {
    return null
  }
}

export function createLocalStorageRepository(
  options: LocalStorageRepositoryOptions = {}
): SiteRepository {
  const storage = options.storage ?? globalThis.localStorage
  const prefix = options.prefix ?? "fio"
  const indexKey = `${prefix}:sites`
  const siteKey = (id: string) => `${prefix}:site:${id}`
  const mutationKey = (id: string) => `${prefix}:mutations:${id}`
  const readIndex = (): SiteSummary[] =>
    summaryListSchema.safeParse(readStoredJson(storage, indexKey)).data ?? []
  const writeIndex = (list: SiteSummary[]) => {
    storage.setItem(indexKey, JSON.stringify(list))
  }
  const readMutations = (id: string): string[] =>
    stringListSchema.safeParse(readStoredJson(storage, mutationKey(id))).data ??
    []
  const store: SiteStore = {
    read: (id) => readSite(storage, siteKey(id)),
    write: (site) => {
      storage.setItem(siteKey(site.id), JSON.stringify(site))
      const others = readIndex().filter((s) => s.id !== site.id)
      writeIndex([...others, summaryOf(site)])
    },
    delete: (id) => {
      storage.removeItem(siteKey(id))
      storage.removeItem(mutationKey(id))
      writeIndex(readIndex().filter((s) => s.id !== id))
    },
    summaries: () => readIndex(),
    seen: (siteId, id) => readMutations(siteId).includes(id),
    remember: (siteId, id) => {
      const list = [...readMutations(siteId), id].slice(-MUTATION_MEMORY)
      storage.setItem(mutationKey(siteId), JSON.stringify(list))
    },
  }
  return createRepository(store, options)
}
