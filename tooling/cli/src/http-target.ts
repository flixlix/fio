import { parseSite, summaryListSchema } from "@workspace/core"
import type {
  ApplyOpsInput,
  ApplyOpsResult,
  RepositoryEvent,
  Site,
  SiteRepository,
} from "@workspace/core"
import { z } from "zod"

import { CliError } from "./errors"

export type HttpOptions = {
  baseUrl: string
  token?: string | null
  fetch?: typeof globalThis.fetch
}

type Request = { method: string; path: string; body?: unknown }

type Reply = { status: number; ok: boolean; body: unknown }

const notFoundStatus = 404
const conflictStatus = 409

const envelope = z.object({ site: z.unknown() }).loose()
const listEnvelope = z.object({ sites: z.unknown() }).loose()
const conflictBody = z.object({
  conflict: z.object({
    version: z.number(),
    site: z.unknown(),
    error: z.string(),
  }),
})

function unwrapSite(body: unknown): Site {
  const parsed = envelope.safeParse(body)
  return parseSite(parsed.success ? parsed.data.site : body)
}

function unwrapList(body: unknown) {
  const parsed = listEnvelope.safeParse(body)
  return summaryListSchema.parse(parsed.success ? parsed.data.sites : body)
}

function requestInit(request: Request, token: string | null) {
  const headers: Record<string, string> = { accept: "application/json" }
  const init: RequestInit = { method: request.method, headers }
  if ("body" in request) {
    headers["content-type"] = "application/json"
    init.body = JSON.stringify(request.body)
  }
  if (token !== null) headers["authorization"] = `Bearer ${token}`
  return init
}

async function bodyOf(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text === "") return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function httpFailure(request: Request, reply: Reply) {
  return new CliError(
    "failed",
    `${request.method} ${request.path} answered ${String(reply.status)}`,
    [JSON.stringify(reply.body)]
  )
}

function sitePath(id: string) {
  return `/sites/${encodeURIComponent(id)}`
}

async function reach(call: () => Promise<Response>, url: string) {
  try {
    return await call()
  } catch (error) {
    throw new CliError("unavailable", `Could not reach ${url}`, [String(error)])
  }
}

function createClient(options: HttpOptions) {
  const doFetch = options.fetch ?? globalThis.fetch
  const root = `${options.baseUrl.replace(/\/+$/u, "")}/api/v1`
  const send = async (request: Request): Promise<Reply> => {
    const url = `${root}${request.path}`
    const response = await reach(async () => {
      const fetched = await doFetch(
        url,
        requestInit(request, options.token ?? null)
      )
      return fetched
    }, url)
    const body = await bodyOf(response)
    return { status: response.status, ok: response.ok, body }
  }
  const expectOk = async (request: Request) => {
    const reply = await send(request)
    if (!reply.ok) throw httpFailure(request, reply)
    return reply.body
  }
  return { send, expectOk }
}

async function applyRemote(
  client: ReturnType<typeof createClient>,
  siteId: string,
  input: ApplyOpsInput
): Promise<ApplyOpsResult> {
  const request = {
    method: "POST",
    path: `${sitePath(siteId)}/ops`,
    body: input,
  }
  const reply = await client.send(request)
  if (reply.status === conflictStatus) {
    const { conflict } = conflictBody.parse(reply.body)
    return { conflict: { ...conflict, site: parseSite(conflict.site) } }
  }
  if (!reply.ok) throw httpFailure(request, reply)
  const site = unwrapSite(reply.body)
  return { site, version: site.version }
}

export function createHttpRepository(options: HttpOptions): SiteRepository {
  const client = createClient(options)
  const listeners = new Set<(event: RepositoryEvent) => void>()
  const emit = (event: RepositoryEvent) => {
    for (const listener of listeners) listener(event)
  }
  return {
    list: async () =>
      unwrapList(await client.expectOk({ method: "GET", path: "/sites" })),
    get: async (id) => {
      const request = { method: "GET", path: sitePath(id) }
      const reply = await client.send(request)
      if (reply.status === notFoundStatus) return null
      if (!reply.ok) throw httpFailure(request, reply)
      return unwrapSite(reply.body)
    },
    save: async (site) => {
      const request = { method: "PUT", path: sitePath(site.id), body: site }
      const saved = unwrapSite(await client.expectOk(request))
      emit({ type: "saved", site: saved })
      return saved
    },
    applyOps: async (siteId, input) => {
      const result = await applyRemote(client, siteId, input)
      if ("site" in result) emit({ type: "saved", site: result.site })
      return result
    },
    remove: async (id) => {
      await client.expectOk({ method: "DELETE", path: sitePath(id) })
      emit({ type: "removed", siteId: id })
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
