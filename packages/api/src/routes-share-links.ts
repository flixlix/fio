import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { listShareLinks, revokeShareLink } from "@workspace/db"
import { HTTPException } from "hono/http-exception"
import { anyMember, requireRole, siteEtag } from "./context"
import type { ApiDeps } from "./context"
import { status } from "./status"
import {
  createShareLinkSchema,
  createdShareLinkSchema,
  errorResponses,
  json,
  shareLinkSchema,
  sharedSiteSchema,
  siteIdParams,
} from "./schemas"
import { createLink, readShared, viewOf } from "./share"

const tags = ["Share links"]
const edgeSeconds = 60

const linkParams = siteIdParams.extend({
  linkId: z
    .string()
    .min(1)
    .openapi({ param: { name: "linkId", in: "path" } }),
})

const tokenParams = z.object({
  token: z
    .string()
    .min(1)
    .openapi({ param: { name: "token", in: "path" } }),
})

const listLinks = createRoute({
  method: "get",
  path: "/sites/{siteId}/share-links",
  tags,
  summary: "List a site's share links, including revoked ones",
  request: { params: siteIdParams },
  responses: {
    200: json(z.array(shareLinkSchema), "Share links"),
    401: errorResponses[401],
    404: errorResponses[404],
  },
})

const createLinkRoute = createRoute({
  method: "post",
  path: "/sites/{siteId}/share-links",
  tags,
  summary: "Create a named, read-only share link",
  description:
    "The token is returned only here; the server keeps only its hash. Put the url in the QR code.",
  request: {
    params: siteIdParams,
    body: {
      content: { "application/json": { schema: createShareLinkSchema } },
    },
  },
  responses: {
    201: json(createdShareLinkSchema, "The link with its token and url"),
    400: errorResponses[400],
    401: errorResponses[401],
    404: errorResponses[404],
  },
})

const revokeLink = createRoute({
  method: "delete",
  path: "/sites/{siteId}/share-links/{linkId}",
  tags,
  summary: "Revoke a share link; QR codes printed with it stop working",
  request: { params: linkParams },
  responses: {
    204: { description: "Revoked" },
    401: errorResponses[401],
    404: errorResponses[404],
  },
})

const readSharedSite = createRoute({
  method: "get",
  path: "/shared/{token}",
  tags,
  summary: "Read a site through a share link, without an account",
  description:
    "Cached at the edge for a minute, so a revoked link can keep working for up to a minute. Links with public visibility hide the electrician's number.",
  request: { params: tokenParams },
  responses: {
    200: json(sharedSiteSchema, "The site, redacted for the link"),
    304: { description: "Unchanged since the ETag you sent" },
    404: errorResponses[404],
  },
})

export function shareLinkRoutes(deps: ApiDeps) {
  return new OpenAPIHono()
    .openapi(listLinks, async (c) => {
      const { siteId } = c.req.valid("param")
      await requireRole(deps, siteId, anyMember)
      const links = await listShareLinks(deps.db, siteId)
      return c.json(
        links.map((link) => viewOf(link)),
        status.ok
      )
    })
    .openapi(createLinkRoute, async (c) => {
      const { siteId } = c.req.valid("param")
      const { user } = await requireRole(deps, siteId, anyMember)
      const created = await createLink(deps, {
        ...c.req.valid("json"),
        siteId,
        createdBy: user.id,
      })
      return c.json(created, status.created)
    })
    .openapi(revokeLink, async (c) => {
      const { siteId, linkId } = c.req.valid("param")
      await requireRole(deps, siteId, anyMember)
      const revoked = await revokeShareLink(
        deps.db,
        { siteId, linkId },
        deps.now()
      )
      if (!revoked) {
        throw new HTTPException(status.notFound, { message: "Link not found" })
      }
      return c.body(null, status.noContent)
    })
    .openapi(readSharedSite, async (c) => {
      const shared = await readShared(deps, c.req.valid("param").token)
      if (!shared) {
        throw new HTTPException(status.notFound, { message: "Link not found" })
      }
      const etag = siteEtag(
        shared.site.id,
        shared.site.version,
        shared.visibility
      )
      c.header("ETag", etag)
      c.header(
        "Cache-Control",
        `public, max-age=0, s-maxage=${String(edgeSeconds)}, must-revalidate`
      )
      if (c.req.header("If-None-Match") === etag) {
        return c.body(null, status.notModified)
      }
      return c.json(shared, status.ok)
    })
}
