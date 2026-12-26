import { z } from "@hono/zod-openapi"
import { opsSchema, siteSchema } from "@workspace/core"
import { historyKinds, memberRoles, shareVisibilities } from "@workspace/db"

const maxMutationIdLength = 128
const maxLinkNameLength = 80

const errorSchema = z.object({ error: z.string() }).openapi("Error")

export const siteIdParams = z.object({
  siteId: z
    .string()
    .min(1)
    .openapi({ param: { name: "siteId", in: "path" } }),
})

export const siteSummarySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    version: z.number().int(),
    updatedAt: z.string(),
    role: z.enum(memberRoles),
  })
  .openapi("SiteSummary")

export const siteBodySchema = siteSchema

export const applyOpsBodySchema = z
  .object({
    baseVersion: z.number().int().min(0),
    ops: opsSchema,
    clientMutationId: z.string().min(1).max(maxMutationIdLength),
  })
  .openapi("ApplyOps")

export const appliedSchema = z
  .object({ site: siteBodySchema, version: z.number().int() })
  .openapi("Applied")

export const conflictSchema = z
  .object({
    conflict: z.object({
      version: z.number().int(),
      site: siteBodySchema,
      error: z.string(),
    }),
  })
  .openapi("Conflict")

const historyPointSchema = z.object({
  version: z.number().int(),
  createdAt: z.string(),
})

const historyEntrySchema = historyPointSchema
  .extend({
    kind: z.enum(historyKinds),
    actor: z.object({ id: z.string(), name: z.string() }).nullable(),
    changes: z.array(z.string()),
    restored: historyPointSchema.nullable(),
  })
  .openapi("HistoryEntry")

export const historyPageSchema = z
  .object({
    entries: z.array(historyEntrySchema),
    next: z.number().int().nullable(),
  })
  .openapi("HistoryPage")

export const restoreBodySchema = z
  .object({ version: z.number().int().min(1) })
  .openapi("RestoreSite")

export const shareLinkSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    visibility: z.enum(shareVisibilities),
    expiresAt: z.string().nullable(),
    revokedAt: z.string().nullable(),
    createdAt: z.string(),
  })
  .openapi("ShareLink")

export const createShareLinkSchema = z
  .object({
    name: z.string().trim().min(1).max(maxLinkNameLength),
    visibility: z.enum(shareVisibilities).default("full"),
    expiresAt: z.iso.datetime().nullable().default(null),
  })
  .openapi("CreateShareLink")

export const createdShareLinkSchema = shareLinkSchema
  .extend({ token: z.string(), url: z.string() })
  .openapi("CreatedShareLink")

export const sharedSiteSchema = z
  .object({
    site: siteBodySchema,
    visibility: z.enum(shareVisibilities),
  })
  .openapi("SharedSite")

export const memberSchema = z
  .object({
    userId: z.string(),
    name: z.string(),
    email: z.string(),
    role: z.enum(memberRoles),
  })
  .openapi("Member")

export const inviteBodySchema = z
  .object({ email: z.email(), role: z.enum(memberRoles).default("editor") })
  .openapi("Invite")

export const acceptInviteSchema = z
  .object({ token: z.string().min(1) })
  .openapi("AcceptInvite")

export const errorResponses = {
  400: { description: "Invalid request body or parameters" },
  401: {
    description: "Not signed in",
    content: { "application/json": { schema: errorSchema } },
  },
  403: {
    description: "Not allowed",
    content: { "application/json": { schema: errorSchema } },
  },
  404: {
    description: "Not found",
    content: { "application/json": { schema: errorSchema } },
  },
} as const

export function json<T>(schema: T, description: string) {
  return { description, content: { "application/json": { schema } } }
}
