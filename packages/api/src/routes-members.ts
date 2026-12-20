import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { listMembers, removeMember } from "@workspace/db"
import { HTTPException } from "hono/http-exception"
import { anyMember, ownerOnly, requireRole, requireUser } from "./context"
import type { ApiDeps } from "./context"
import { status } from "./status"
import { redeemInvite, sendInvite } from "./invites"
import {
  acceptInviteSchema,
  errorResponses,
  inviteBodySchema,
  json,
  memberSchema,
  siteIdParams,
} from "./schemas"

const tags = ["Members"]

const memberParams = siteIdParams.extend({
  userId: z
    .string()
    .min(1)
    .openapi({ param: { name: "userId", in: "path" } }),
})

const list = createRoute({
  method: "get",
  path: "/sites/{siteId}/members",
  tags,
  summary: "List a site's owners and editors",
  request: { params: siteIdParams },
  responses: {
    200: json(z.array(memberSchema), "Members"),
    401: errorResponses[401],
    404: errorResponses[404],
  },
})

const invite = createRoute({
  method: "post",
  path: "/sites/{siteId}/invites",
  tags,
  summary: "Email someone a link to become an editor or owner",
  request: {
    params: siteIdParams,
    body: { content: { "application/json": { schema: inviteBodySchema } } },
  },
  responses: {
    202: { description: "Invite sent" },
    400: errorResponses[400],
    401: errorResponses[401],
    403: errorResponses[403],
    404: errorResponses[404],
  },
})

const accept = createRoute({
  method: "post",
  path: "/invites/accept",
  tags,
  summary: "Accept an invite as the signed-in user",
  request: {
    body: { content: { "application/json": { schema: acceptInviteSchema } } },
  },
  responses: {
    200: json(z.object({ siteId: z.string() }), "You are now a member"),
    400: errorResponses[400],
    401: errorResponses[401],
  },
})

const remove = createRoute({
  method: "delete",
  path: "/sites/{siteId}/members/{userId}",
  tags,
  summary: "Remove a member; members can also remove themselves",
  request: { params: memberParams },
  responses: {
    204: { description: "Removed" },
    401: errorResponses[401],
    403: errorResponses[403],
    404: errorResponses[404],
  },
})

const reasons = {
  invalid: "This invite link is not valid or was already used",
  expired: "This invite link has expired",
  "other-email": "This invite was sent to a different email address",
} as const

export function memberRoutes(deps: ApiDeps) {
  return new OpenAPIHono()
    .openapi(list, async (c) => {
      const { siteId } = c.req.valid("param")
      await requireRole(deps, siteId, anyMember)
      return c.json(await listMembers(deps.db, siteId), status.ok)
    })
    .openapi(invite, async (c) => {
      const { siteId } = c.req.valid("param")
      const { user } = await requireRole(deps, siteId, ownerOnly)
      await sendInvite(deps, { ...c.req.valid("json"), siteId, from: user })
      return c.body(null, status.accepted)
    })
    .openapi(accept, async (c) => {
      const user = requireUser(deps)
      const result = await redeemInvite(deps, c.req.valid("json").token, user)
      if (!result.ok) {
        return c.json({ error: reasons[result.reason] }, status.badRequest)
      }
      return c.json({ siteId: result.siteId }, status.ok)
    })
    .openapi(remove, async (c) => {
      const { siteId, userId } = c.req.valid("param")
      const self = requireUser(deps).id === userId
      await requireRole(deps, siteId, self ? anyMember : ownerOnly)
      const removed = await removeMember(deps.db, siteId, userId)
      if (!removed) {
        throw new HTTPException(status.notFound, {
          message: "Member not found",
        })
      }
      return c.body(null, status.noContent)
    })
}
