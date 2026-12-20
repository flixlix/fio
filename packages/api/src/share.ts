import type { Site } from "@workspace/core"
import { findShareLinkByHash, findSite, insertShareLink } from "@workspace/db"
import type { ShareLink, ShareVisibility } from "@workspace/db"
import type { ApiDeps } from "./context"
import { redactSite } from "./redact"
import { hashToken, newId, newToken } from "./tokens"

export type ShareLinkView = {
  id: string
  name: string
  visibility: ShareVisibility
  expiresAt: string | null
  revokedAt: string | null
  createdAt: string
}

export function viewOf(link: ShareLink): ShareLinkView {
  return {
    id: link.id,
    name: link.name,
    visibility: link.visibility,
    expiresAt: link.expiresAt?.toISOString() ?? null,
    revokedAt: link.revokedAt?.toISOString() ?? null,
    createdAt: link.createdAt.toISOString(),
  }
}

export function shareUrl(publicUrl: string, token: string): string {
  return new URL(`/s/${token}`, publicUrl).toString()
}

export async function createLink(
  deps: ApiDeps,
  input: {
    siteId: string
    name: string
    visibility: ShareVisibility
    expiresAt: string | null
    createdBy: string
  }
) {
  const token = newToken()
  const link = await insertShareLink(deps.db, {
    id: newId("share"),
    siteId: input.siteId,
    name: input.name,
    tokenHash: await hashToken(token),
    visibility: input.visibility,
    expiresAt: input.expiresAt === null ? null : new Date(input.expiresAt),
    createdBy: input.createdBy,
  })
  return { ...viewOf(link), token, url: shareUrl(deps.publicUrl, token) }
}

function isUsable(link: ShareLink, now: Date): boolean {
  if (link.revokedAt !== null) return false
  return link.expiresAt === null || link.expiresAt > now
}

export async function readShared(
  deps: ApiDeps,
  token: string
): Promise<{ site: Site; visibility: ShareVisibility } | null> {
  const link = await findShareLinkByHash(deps.db, await hashToken(token))
  if (!link || !isUsable(link, deps.now())) return null
  const site = await findSite(deps.db, link.siteId)
  if (!site) return null
  return {
    site: redactSite(site, link.visibility),
    visibility: link.visibility,
  }
}
