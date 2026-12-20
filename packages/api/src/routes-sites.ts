import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { createSiteStore, removeSite } from "@workspace/db"
import { HTTPException } from "hono/http-exception"
import {
  anyMember,
  ownerOnly,
  requireRole,
  requireUser,
  siteEtag,
} from "./context"
import type { ApiDeps } from "./context"
import { status } from "./status"
import {
  errorResponses,
  json,
  siteBodySchema,
  siteIdParams,
  siteSummarySchema,
} from "./schemas"

const tags = ["Sites"]

const listSites = createRoute({
  method: "get",
  path: "/sites",
  tags,
  summary: "List the sites you are a member of",
  responses: {
    200: json(z.array(siteSummarySchema), "Your sites, most recent first"),
    401: errorResponses[401],
  },
})

const createSite = createRoute({
  method: "post",
  path: "/sites",
  tags,
  summary: "Create or import a site; you become its owner",
  request: {
    body: { content: { "application/json": { schema: siteBodySchema } } },
  },
  responses: {
    201: json(siteBodySchema, "The created site at version 1"),
    401: errorResponses[401],
    409: json(z.object({ error: z.string() }), "A site with this id exists"),
  },
})

const getSite = createRoute({
  method: "get",
  path: "/sites/{siteId}",
  tags,
  summary: "Read a site; send If-None-Match to skip an unchanged one",
  request: { params: siteIdParams },
  responses: {
    200: json(siteBodySchema, "The site"),
    304: { description: "Unchanged since the ETag you sent" },
    401: errorResponses[401],
    404: errorResponses[404],
  },
})

const replaceSite = createRoute({
  method: "put",
  path: "/sites/{siteId}",
  tags,
  summary: "Replace a whole site, for imports and restores",
  request: {
    params: siteIdParams,
    body: { content: { "application/json": { schema: siteBodySchema } } },
  },
  responses: {
    200: json(siteBodySchema, "The replaced site"),
    400: errorResponses[400],
    401: errorResponses[401],
    403: errorResponses[403],
    404: errorResponses[404],
  },
})

const deleteSite = createRoute({
  method: "delete",
  path: "/sites/{siteId}",
  tags,
  summary: "Delete a site with its history, members and share links",
  request: { params: siteIdParams },
  responses: {
    204: { description: "Deleted" },
    401: errorResponses[401],
    403: errorResponses[403],
    404: errorResponses[404],
  },
})

export function siteRoutes(deps: ApiDeps) {
  return new OpenAPIHono()
    .openapi(listSites, async (c) => {
      const user = requireUser(deps)
      const sites = await createSiteStore(deps.db).listForUser(user.id)
      return c.json(sites, status.ok)
    })
    .openapi(createSite, async (c) => {
      const user = requireUser(deps)
      const store = createSiteStore(deps.db, { now: deps.now })
      const body = c.req.valid("json")
      if (await store.get(body.id)) {
        return c.json(
          { error: "A site with this id already exists" },
          status.conflict
        )
      }
      const site = await store.create(body, user.id)
      return c.json(site, status.created)
    })
    .openapi(getSite, async (c) => {
      const { siteId } = c.req.valid("param")
      await requireRole(deps, siteId, anyMember)
      const site = await createSiteStore(deps.db).get(siteId)
      if (!site) {
        throw new HTTPException(status.notFound, { message: "Site not found" })
      }
      const etag = siteEtag(site.id, site.version)
      c.header("ETag", etag)
      c.header("Cache-Control", "private, no-cache")
      if (c.req.header("If-None-Match") === etag) {
        return c.body(null, status.notModified)
      }
      return c.json(site, status.ok)
    })
    .openapi(replaceSite, async (c) => {
      const { siteId } = c.req.valid("param")
      const { user } = await requireRole(deps, siteId, anyMember)
      const body = c.req.valid("json")
      if (body.id !== siteId) {
        return c.json(
          { error: "The site id does not match the URL" },
          status.badRequest
        )
      }
      const store = createSiteStore(deps.db, { now: deps.now })
      const site = await store.replace(body, {
        userId: user.id,
        source: "import",
      })
      return c.json(site, status.ok)
    })
    .openapi(deleteSite, async (c) => {
      const { siteId } = c.req.valid("param")
      await requireRole(deps, siteId, ownerOnly)
      await removeSite(deps.db, siteId)
      return c.body(null, status.noContent)
    })
}
