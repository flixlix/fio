import { createLocalStorageRepository } from "@workspace/core"
import type { Site, StorageLike } from "@workspace/core"

export type StorageSnapshot = Record<string, string>

function snapshotStorage() {
  const data = new Map<string, string>()
  const storage: StorageLike = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
  return { storage, data }
}

export async function localStorageSnapshot(
  sites: readonly Site[],
  prefix = "fio"
): Promise<StorageSnapshot> {
  const { storage, data } = snapshotStorage()
  await Promise.all(
    sites.map(async (site) => {
      const repository = createLocalStorageRepository({
        storage,
        prefix,
        now: () => new Date(site.updatedAt),
      })
      await repository.save({ ...site, version: Math.max(0, site.version - 1) })
    })
  )
  return Object.fromEntries(data)
}
