import { parseSite, siteRoles } from "@workspace/core"
import type { Op, Site } from "@workspace/core"
import { z } from "zod"
import { ApiError } from "./api-error"
import { OfflineError } from "./errors"

export { ApiError } from "./api-error"
export { OfflineError } from "./errors"

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export type OpsRequest = {
  baseVersion: number
  ops: Op[]
  clientMutationId: string
}

export type OpsResponse =
  | { site: Site; version: number }
  | { conflict: { version: number; site: Site; error: string } }

const summarySchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    version: z.number().int(),
    updatedAt: z.string(),
    role: z.enum(siteRoles),
  })
)

const errorSchema = z.object({ error: z.string() })
const appliedSchema = z.object({ site: z.unknown(), version: z.number().int() })
const conflictSchema = z.object({
  conflict: z.object({
    version: z.number().int(),
    site: z.unknown(),
    error: z.string(),
  }),
})

const translatedSchema = z.object({ labels: z.array(z.string()) })

const status = { notFound: 404, conflict: 409, serverError: 500 } as const

export type RemoteSummary = z.infer<typeof summarySchema>[number]

async function failure(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null)
  const parsed = errorSchema.safeParse(body)
  return new ApiError(
    response.status,
    parsed.success ? parsed.data.error : response.statusText
  )
}

async function expectOk(response: Response): Promise<Response> {
  if (response.status >= status.serverError) {
    throw new OfflineError(await failure(response))
  }
  if (!response.ok) throw await failure(response)
  return response
}

export function createApiClient(options: {
  baseUrl: string
  fetch: FetchLike
}) {
  const call = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers)
    headers.set("content-type", "application/json")
    try {
      return await options.fetch(`${options.baseUrl}/api/v1${path}`, {
        credentials: "include",
        ...init,
        headers,
      })
    } catch (error) {
      throw new OfflineError(error)
    }
  }
  return {
    listSites: async () => {
      const response = await expectOk(await call("/sites"))
      return summarySchema.parse(await response.json())
    },
    getSite: async (siteId: string): Promise<Site | null> => {
      const response = await call(`/sites/${encodeURIComponent(siteId)}`)
      if (response.status === status.notFound) return null
      await expectOk(response)
      return parseSite(await response.json())
    },
    createSite: async (site: Site) => {
      const body = JSON.stringify(site)
      const response = await expectOk(
        await call("/sites", { method: "POST", body })
      )
      return parseSite(await response.json())
    },
    replaceSite: async (site: Site) => {
      const path = `/sites/${encodeURIComponent(site.id)}`
      const body = JSON.stringify(site)
      const response = await expectOk(await call(path, { method: "PUT", body }))
      return parseSite(await response.json())
    },
    deleteSite: async (siteId: string) => {
      const path = `/sites/${encodeURIComponent(siteId)}`
      await expectOk(await call(path, { method: "DELETE" }))
    },
    removeMember: async (siteId: string, userId: string) => {
      const path = `/sites/${encodeURIComponent(siteId)}/members/${encodeURIComponent(userId)}`
      await expectOk(await call(path, { method: "DELETE" }))
    },
    translateLabels: async (language: string, labels: readonly string[]) => {
      const body = JSON.stringify({ language, labels })
      const response = await call("/label-translations", {
        method: "POST",
        body,
      })
      if (!response.ok) throw await failure(response)
      const translated = translatedSchema.parse(await response.json())
      return new Map(
        labels.map((label, i) => [label, translated.labels[i] ?? label])
      )
    },
    postOps: async (
      siteId: string,
      request: OpsRequest
    ): Promise<OpsResponse> => {
      const path = `/sites/${encodeURIComponent(siteId)}/ops`
      const body = JSON.stringify(request)
      const response = await call(path, { method: "POST", body })
      if (response.status === status.conflict) {
        const { conflict } = conflictSchema.parse(await response.json())
        return { conflict: { ...conflict, site: parseSite(conflict.site) } }
      }
      await expectOk(response)
      const applied = appliedSchema.parse(await response.json())
      return { site: parseSite(applied.site), version: applied.version }
    },
  }
}

export type ApiClient = ReturnType<typeof createApiClient>
