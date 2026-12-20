import { authSettingsFromEnv, createAuth } from "@workspace/auth"
import type { Auth, AuthSession } from "@workspace/auth"
import type { Database } from "@workspace/db"
import type { WorkerEnv } from "./env"

export function authFor(env: WorkerEnv, db: Database): Auth {
  return createAuth({
    db,
    settings: authSettingsFromEnv(env),
    sendEmail: async (email) => {
      await env.EMAIL_QUEUE.send(email)
    },
  })
}

export async function sessionOf(
  auth: Auth,
  request: Request
): Promise<AuthSession | null> {
  const session = await auth.api.getSession({ headers: request.headers })
  return session
}
