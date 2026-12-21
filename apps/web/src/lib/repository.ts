import {
  createLocalStorageRepository,
  createMemoryRepository,
  createMockAiEditor,
} from "@workspace/core"
import type { AiEditor, SiteRepository } from "@workspace/core"
import {
  adoptLocalSites,
  createApiClient,
  createLocalCache,
  createSyncedRepository,
} from "@workspace/client"
import type { AdoptReport, SyncedRepository } from "@workspace/client"

import { authClient } from "@/lib/auth-client"

export type RepositoryMode = "local" | "remote"

let local: SiteRepository | null = null
let remote: SyncedRepository | null = null
let aiEditor: AiEditor | null = null
let checked: Promise<RepositoryMode> | null = null
let adopting: Promise<AdoptReport> | null = null

const lastSiteKey = "fio:last-site"
const modeKey = "fio:mode"
const linkSentKey = "fio:link-sent"
const linkLifetimeMs = 900_000

function hasLocalStorage(): boolean {
  return "localStorage" in globalThis
}

function storedMode(): RepositoryMode {
  try {
    return globalThis.localStorage.getItem(modeKey) === "remote"
      ? "remote"
      : "local"
  } catch {
    return "local"
  }
}

function localRepository(): SiteRepository {
  local ??= hasLocalStorage()
    ? createLocalStorageRepository()
    : createMemoryRepository()
  return local
}

function apiClient() {
  return createApiClient({
    baseUrl: globalThis.location.origin,
    fetch: async (input, init) => {
      const response = await globalThis.fetch(input, init)
      return response
    },
  })
}

export function remoteRepository(): SyncedRepository {
  remote ??= createSyncedRepository({
    api: apiClient(),
    cache: createLocalCache(globalThis.localStorage),
  })
  return remote
}

async function runAdopt(): Promise<AdoptReport> {
  try {
    const report = await adoptLocalSites({
      api: apiClient(),
      local: localRepository(),
    })
    return report
  } finally {
    adopting = null
  }
}

export async function adoptLocal(): Promise<AdoptReport> {
  adopting ??= runAdopt()
  const report = await adopting
  return report
}

export function rememberLinkSent(): boolean {
  try {
    globalThis.localStorage.setItem(linkSentKey, String(Date.now()))
    return true
  } catch {
    return false
  }
}

function forgetLinkSent(): boolean {
  try {
    globalThis.localStorage.removeItem(linkSentKey)
    return true
  } catch {
    return false
  }
}

function linkPending(): boolean {
  try {
    const sent = Number(globalThis.localStorage.getItem(linkSentKey))
    return sent > 0 && Date.now() - sent < linkLifetimeMs
  } catch {
    return false
  }
}

export function repositoryMode(): RepositoryMode {
  return hasLocalStorage() ? storedMode() : "local"
}

export function setRepositoryMode(mode: RepositoryMode): void {
  try {
    globalThis.localStorage.setItem(modeKey, mode)
  } catch {
    return
  }
  checked = Promise.resolve(mode)
}

async function checkSession(): Promise<RepositoryMode> {
  try {
    const { data, error } = await authClient.getSession()
    if (error) return repositoryMode()
    const mode = data ? "remote" : "local"
    setRepositoryMode(mode)
    if (mode === "remote") {
      forgetLinkSent()
      await adoptLocal()
    }
    return mode
  } catch {
    return repositoryMode()
  }
}

export async function ensureRepositoryMode(): Promise<RepositoryMode> {
  if (!hasLocalStorage()) return "local"
  if (storedMode() === "local" && !linkPending()) return "local"
  checked ??= checkSession()
  const mode = await checked
  return mode
}

export function getRepository(): SiteRepository {
  return repositoryMode() === "remote" ? remoteRepository() : localRepository()
}

export function getAiEditor(): AiEditor {
  aiEditor ??= createMockAiEditor()
  return aiEditor
}

export function rememberSite(id: string): boolean {
  try {
    globalThis.localStorage.setItem(lastSiteKey, id)
    return true
  } catch {
    return false
  }
}

export function lastSiteId(): string | null {
  try {
    return globalThis.localStorage.getItem(lastSiteKey)
  } catch {
    return null
  }
}

const accountKeyPrefix = "fio:remote"

function clearAccountCache(): boolean {
  try {
    const storage = globalThis.localStorage
    const keys = Array.from({ length: storage.length }, (_, i) =>
      storage.key(i)
    ).filter((key): key is string => key?.startsWith(accountKeyPrefix) === true)
    for (const key of keys) storage.removeItem(key)
    storage.removeItem(lastSiteKey)
    return true
  } catch {
    return false
  }
}

export function forgetAccount(): void {
  remote = null
  clearAccountCache()
  setRepositoryMode("local")
}

export async function flushAccountEdits(): Promise<boolean> {
  if (remote === null) return true
  try {
    await remote.flush()
    return true
  } catch {
    return false
  }
}
