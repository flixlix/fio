import { OpenAPIHono, createRoute } from "@hono/zod-openapi"
import { createSiteStore } from "@workspace/db"
import { anyMember, requireRole } from "./context"
import type { ApiDeps } from "./context"
import { status } from "./status"
import {
  appliedSchema,
  applyOpsBodySchema,
  conflictSchema,
  errorResponses,
  json,
  siteIdParams,
} from "./schemas"

const tags = ["Edits"]

const applyOps = createRoute({
  method: "post",
  path: "/sites/{siteId}/ops",
  tags,
  summary: "Apply edits to the latest version of a site",
  description:
    "Ops are applied to the latest version even when baseVersion is older; last write wins per entity. A repeated clientMutationId returns the current site without applying again. 409 means an op no longer applies to the current site.",
  request: {
    params: siteIdParams,
    body: { content: { "application/json": { schema: applyOpsBodySchema } } },
  },
  responses: {
    200: json(appliedSchema, "Applied; the new site and version"),
    400: errorResponses[400],
    401: errorResponses[401],
    403: errorResponses[403],
    404: errorResponses[404],
    409: json(conflictSchema, "An op does not apply to the current site"),
  },
})

export function opsRoutes(deps: ApiDeps) {
  return new OpenAPIHono().openapi(applyOps, async (c) => {
    const { siteId } = c.req.valid("param")
    const { user } = await requireRole(deps, siteId, anyMember)
    const store = createSiteStore(deps.db, { now: deps.now })
    const result = await store.applyOps(siteId, c.req.valid("json"), {
      userId: user.id,
      source: "editor",
    })
    if ("conflict" in result) return c.json(result, status.conflict)
    return c.json(result, status.ok)
  })
}
