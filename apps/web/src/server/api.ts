import { createApi } from "@workspace/api"
import type { ApiUser } from "@workspace/api"
import type { Database } from "@workspace/db"
import { claudeClient, createPhotoReader } from "@workspace/photo"
import type { ReadPhotos } from "@workspace/photo"
import { captureMessage } from "@sentry/cloudflare"
import { authFor, sessionOf } from "./auth"
import type { WorkerEnv } from "./env"

async function userOf(
  env: WorkerEnv,
  db: Database,
  request: Request
): Promise<ApiUser | null> {
  const session = await sessionOf(authFor(env, db), request)
  if (!session) return null
  const { id, email, name } = session.user
  return { id, email, name }
}

function photoReaderFor(env: WorkerEnv): ReadPhotos | null {
  const key = env.ANTHROPIC_API_KEY ?? ""
  if (key === "") return null
  const read = createPhotoReader(claudeClient(key))
  return async (photos) => {
    const result = await read(photos)
    if (result.status === "failed") {
      captureMessage(`Panel photo not read: ${result.reason}`, "error")
    }
    return result
  }
}

export async function apiResponse(
  env: WorkerEnv,
  db: Database,
  request: Request
): Promise<Response> {
  const api = createApi({
    db,
    user: await userOf(env, db, request),
    publicUrl: env.BETTER_AUTH_URL,
    now: () => new Date(),
    sendEmail: async (email) => {
      await env.EMAIL_QUEUE.send(email)
    },
    readPhotos: photoReaderFor(env),
  })
  const response = await api.fetch(request)
  return response
}
