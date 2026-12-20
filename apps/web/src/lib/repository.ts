import {
  createLocalStorageRepository,
  createMemoryRepository,
  createMockAiEditor,
} from "@workspace/core"
import type { AiEditor, SiteRepository } from "@workspace/core"

let repository: SiteRepository | null = null
let aiEditor: AiEditor | null = null

const lastSiteKey = "fio:last-site"

function hasLocalStorage(): boolean {
  return "localStorage" in globalThis
}

export function getRepository(): SiteRepository {
  repository ??= hasLocalStorage()
    ? createLocalStorageRepository()
    : createMemoryRepository()
  return repository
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
