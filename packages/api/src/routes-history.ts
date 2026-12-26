import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { createSiteStore } from "@workspace/db"
import type { HistoryEntry } from "@workspace/db"
import { anyMember, requireRole } from "./context"
import type { ApiDeps } from "./context"
import {
  errorResponses,
  historyPageSchema,
  json,
  restoreBodySchema,
  siteBodySchema,
  siteIdParams,
} from "./schemas"
import { status } from "./status"

const tags = ["History"]

const history = createRoute({
  method: "get",
  path: "/sites/{siteId}/history",
  tags,
  summary: "What changed, by whom and when, newest first",
  description:
    "Edits a member makes in one sitting are one entry. Pass next as before to read older entries.",
  request: {
    params: siteIdParams,
    query: z.object({
      before: z.coerce.number().int().min(1).optional(),
    }),
  },
  responses: {
    200: json(historyPageSchema, "Changes in plain words"),
    401: errorResponses[401],
    404: errorResponses[404],
  },
})

const restore = createRoute({
  method: "post",
  path: "/sites/{siteId}/restore",
  tags,
  summary: "Go back to an earlier version; this is saved as a new version",
  request: {
    params: siteIdParams,
    body: { content: { "application/json": { schema: restoreBodySchema } } },
  },
  responses: {
    200: json(siteBodySchema, "The site as it was, at a new version"),
    400: errorResponses[400],
    401: errorResponses[401],
    403: errorResponses[403],
    404: errorResponses[404],
  },
})

function toBody({ createdAt, restored, ...entry }: HistoryEntry) {
  return {
    ...entry,
    createdAt: createdAt.toISOString(),
    restored: restored
      ? {
          version: restored.version,
          createdAt: restored.createdAt.toISOString(),
        }
      : null,
  }
}

export function historyRoutes(deps: ApiDeps) {
  return new OpenAPIHono()
    .openapi(history, async (c) => {
      const { siteId } = c.req.valid("param")
      await requireRole(deps, siteId, anyMember)
      const { before = null } = c.req.valid("query")
      const page = await createSiteStore(deps.db).history(siteId, before)
      return c.json(
        { entries: page.entries.map((e) => toBody(e)), next: page.next },
        status.ok
      )
    })
    .openapi(restore, async (c) => {
      const { siteId } = c.req.valid("param")
      const { user } = await requireRole(deps, siteId, anyMember)
      const store = createSiteStore(deps.db, { now: deps.now })
      const site = await store.restore(siteId, c.req.valid("json").version, {
        userId: user.id,
        source: "editor",
      })
      return c.json(site, status.ok)
    })
}
