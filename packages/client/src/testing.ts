import { createApi } from "@workspace/api"
import type { StorageLike } from "@workspace/core"
import { users } from "@workspace/db"
import { createTestDatabase } from "@workspace/db/testing"
import type { TranslateLabels } from "@workspace/translate"
import { createApiClient } from "./api"
import { createLocalCache } from "./cache"
import { createSyncedRepository } from "./synced"

export function memoryStorage(): StorageLike {
  const items = new Map<string, string>()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value)
    },
    removeItem: (key) => {
      items.delete(key)
    },
  }
}

const user = { id: "u1", email: "owner@example.com", name: "Owner" }
const stranger = { id: "u2", email: "stranger@example.com", name: "Stranger" }

type HarnessUser = typeof user

export async function createClientHarness(
  translator: TranslateLabels | null = null
) {
  const db = await createTestDatabase()
  await db.insert(users).values([user, stranger])
  const network = { online: true }
  const fetchAs =
    (who: HarnessUser) => async (input: string, init?: RequestInit) => {
      if (!network.online) throw new TypeError("Failed to fetch")
      const api = createApi({
        db,
        user: who,
        publicUrl: "https://fio.test",
        now: () => new Date(),
        sendEmail: async () => {
          await Promise.resolve()
        },
        readPhotos: null,
        translateLabels: translator,
      })
      const response = await api.request(
        input.replace("https://fio.test", ""),
        init
      )
      return response
    }
  const storage = memoryStorage()
  const api = createApiClient({
    baseUrl: "https://fio.test",
    fetch: fetchAs(user),
  })
  const strangerApi = createApiClient({
    baseUrl: "https://fio.test",
    fetch: fetchAs(stranger),
  })
  let counter = 0
  const repository = createSyncedRepository({
    api,
    cache: createLocalCache(storage),
    newId: () => {
      counter += 1
      return `m${String(counter)}`
    },
  })
  return { repository, network, storage, api, strangerApi }
}
