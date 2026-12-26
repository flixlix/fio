import { users } from "@workspace/db"
import type { Database } from "@workspace/db"
import type { ReadPhotos } from "@workspace/photo"
import type { TranslateLabels } from "@workspace/translate"
import { createTestDatabase } from "@workspace/db/testing"
import { createApi } from "./app"
import type { ApiEmail, ApiUser } from "./context"

export const alice: ApiUser = {
  id: "u_alice",
  email: "alice@example.com",
  name: "Alice",
}
export const bob: ApiUser = {
  id: "u_bob",
  email: "bob@example.com",
  name: "Bob",
}

export type Harness = {
  db: Database
  outbox: ApiEmail[]
  call: (
    user: ApiUser | null,
    request: {
      method: string
      path: string
      body?: unknown
      headers?: Record<string, string>
    }
  ) => Promise<Response>
}

export async function createHarness(
  readPhotos: ReadPhotos | null = null,
  translateLabels: TranslateLabels | null = null
): Promise<Harness> {
  const db = await createTestDatabase()
  await db.insert(users).values([alice, bob])
  const outbox: ApiEmail[] = []
  const call: Harness["call"] = async (user, request) => {
    const api = createApi({
      db,
      user,
      publicUrl: "https://fio.test",
      now: () => new Date(),
      sendEmail: async (email) => {
        await Promise.resolve()
        outbox.push(email)
      },
      readPhotos,
      translateLabels,
    })
    const init: RequestInit = {
      method: request.method,
      headers: { "content-type": "application/json", ...request.headers },
    }
    if ("body" in request) init.body = JSON.stringify(request.body)
    const response = await api.request(`/api/v1${request.path}`, init)
    return response
  }
  return { db, outbox, call }
}
