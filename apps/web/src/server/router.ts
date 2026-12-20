import { authFor } from "./auth"
import { withDatabase } from "./database"
import type { WorkerEnv } from "./env"
import { healthResponse } from "./health"

const authPrefix = "/api/auth/"

export async function routeRequest(
  request: Request,
  env: WorkerEnv
): Promise<Response | null> {
  const { pathname } = new URL(request.url)
  if (pathname === "/api/health") {
    const health = await healthResponse(env)
    return health
  }
  if (!pathname.startsWith(authPrefix)) return null
  const response = await withDatabase(env, async (db) => {
    const auth = authFor(env, db)
    const handled = await auth.handler(request)
    return handled
  })
  return response
}
