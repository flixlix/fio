import {
  createLocalStorageRepository,
  createMemoryRepository,
  createMockAiEditor,
} from "@workspace/core"
import type { AiEditor, SiteRepository } from "@workspace/core"
import {
  createApiClient,
  createLocalCache,
  createSyncedRepository,
} from "@workspace/client"
import type { SyncedRepository } from "@workspace/client"

import { authClient } from "@/lib/auth-client"

export type RepositoryMode = "local" | "remote"

let local: SiteRepository | null = null
let remote: SyncedRepository | null = null
let aiEditor: AiEditor | null = null
let checked: Promise<RepositoryMode> | null = null

const lastSiteKey = "fio:last-site"
const modeKey = "fio:mode"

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

export function remoteRepository(): SyncedRepository {
  remote ??= createSyncedRepository({
    api: createApiClient({
      baseUrl: globalThis.location.origin,
      fetch: async (input, init) => {
        const response = await globalThis.fetch(input, init)
        return response
      },
    }),
    cache: createLocalCache(globalThis.localStorage),
  })
  return remote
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
    return mode
  } catch {
    return repositoryMode()
  }
}

export async function ensureRepositoryMode(): Promise<RepositoryMode> {
  if (!hasLocalStorage() || storedMode() === "local") return "local"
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
