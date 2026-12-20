import {
  createLocalStorageRepository,
  createMemoryRepository,
  createMockAiEditor,
  type AiEditor,
  type SiteRepository,
} from "@workspace/core"

let repository: SiteRepository | null = null
let aiEditor: AiEditor | null = null

export function getRepository(): SiteRepository {
  if (!repository) {
    repository =
      typeof window !== "undefined" && window.localStorage
        ? createLocalStorageRepository()
        : createMemoryRepository()
  }
  return repository
}

export function getAiEditor(): AiEditor {
  if (!aiEditor) aiEditor = createMockAiEditor()
  return aiEditor
}

const lastSiteKey = "fio:last-site"

export function rememberSite(id: string) {
  try {
    window.localStorage.setItem(lastSiteKey, id)
  } catch {
    return
  }
}

export function lastSiteId(): string | null {
  try {
    return window.localStorage.getItem(lastSiteKey)
  } catch {
    return null
  }
}
