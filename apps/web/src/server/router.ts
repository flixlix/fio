import { apiResponse } from "./api"
import { authFor } from "./auth"
import { withDatabase } from "./database"
import { cachedResponse, isCacheableShare } from "./edge-cache"
import type { WorkerEnv } from "./env"
import { healthResponse } from "./health"

const authPrefix = "/api/auth/"
const unavailable = 503

function isConfigured(env: WorkerEnv): boolean {
  return [env.DATABASE_URL, env.BETTER_AUTH_SECRET].every(
    (value) => typeof value === "string" && value !== ""
  )
}

function notConfigured(): Response {
  return Response.json(
    { error: "Accounts aren't set up on this server" },
    { status: unavailable }
  )
}
const apiPrefix = "/api/v1/"

export type RouteContext = {
  env: WorkerEnv
  keepAlive: (work: Promise<unknown>) => void
}

async function authResponse(env: WorkerEnv, request: Request) {
  const response = await withDatabase(env, async (db) => {
    const handled = await authFor(env, db).handler(request)
    return handled
  })
  return response
}

async function versionedApiResponse(context: RouteContext, request: Request) {
  const load = async () => {
    const response = await withDatabase(context.env, async (db) => {
      const handled = await apiResponse(context.env, db, request)
      return handled
    })
    return response
  }
  if (!isCacheableShare(request)) {
    const direct = await load()
    return direct
  }
  const response = await cachedResponse(request, load, context.keepAlive)
  return response
}

export async function routeRequest(
  request: Request,
  context: RouteContext
): Promise<Response | null> {
  const { pathname } = new URL(request.url)
  if (pathname === "/api/health") {
    const health = await healthResponse(context.env)
    return health
  }
  const backend =
    pathname.startsWith(authPrefix) || pathname.startsWith(apiPrefix)
  if (backend && !isConfigured(context.env)) return notConfigured()
  if (pathname.startsWith(authPrefix)) {
    const response = await authResponse(context.env, request)
    return response
  }
  if (pathname.startsWith(apiPrefix) || pathname === "/api/v1") {
    const response = await versionedApiResponse(context, request)
    return response
  }
  return null
}
