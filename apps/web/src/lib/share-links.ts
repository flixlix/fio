import { parseSite } from "@workspace/core"
import type { Site } from "@workspace/core"
import { z } from "zod"

import { track } from "@/lib/analytics"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

const tokenPattern = /^[0-9A-Za-z]{22}$/u

const shareLinkSchema = z.object({
  id: z.string(),
  name: z.string(),
  visibility: z.enum(["full", "public"]),
  expiresAt: z.string().nullable(),
  revokedAt: z.string().nullable(),
  createdAt: z.string(),
})

const sharedSiteSchema = z.object({
  site: z.unknown(),
  visibility: z.enum(["full", "public"]),
})

export type ShareLink = z.infer<typeof shareLinkSchema>
export type ShareLinkState = "active" | "revoked" | "expired"

const notFound = 404

function linksPath(siteId: string): string {
  return `/api/v1/sites/${encodeURIComponent(siteId)}/share-links`
}

function urlOf(body: unknown): string {
  if (typeof body === "object" && body !== null && "url" in body) {
    const { url } = body
    if (typeof url === "string" && url !== "") return url
  }
  throw new Error("The share link has no url")
}

export function isShareToken(value: string): boolean {
  return tokenPattern.test(value)
}

export function formatShareDate(iso: string): string {
  return dateFormat.format(new Date(iso))
}

export function shareLinkState(
  link: ShareLink,
  now: Date = new Date()
): ShareLinkState {
  if (link.revokedAt !== null) return "revoked"
  if (link.expiresAt !== null && new Date(link.expiresAt) <= now) {
    return "expired"
  }
  return "active"
}

export async function readSharedSite(token: string): Promise<Site | null> {
  const response = await globalThis.fetch(
    `/api/v1/shared/${encodeURIComponent(token)}`,
    { credentials: "omit" }
  )
  if (response.status === notFound) return null
  if (!response.ok) throw new Error(`Shared site failed: ${response.status}`)
  const { site } = sharedSiteSchema.parse(await response.json())
  return parseSite(site)
}

export async function listShareLinks(siteId: string): Promise<ShareLink[]> {
  const response = await globalThis.fetch(linksPath(siteId), {
    credentials: "same-origin",
  })
  if (!response.ok) throw new Error(`Share links failed: ${response.status}`)
  return z.array(shareLinkSchema).parse(await response.json())
}

export async function revokeShareLink(
  siteId: string,
  linkId: string
): Promise<void> {
  const response = await globalThis.fetch(
    `${linksPath(siteId)}/${encodeURIComponent(linkId)}`,
    { method: "DELETE", credentials: "same-origin" }
  )
  if (!response.ok) throw new Error(`Revoke failed: ${response.status}`)
  track("Share link revoked", {})
}

export async function createShareLink(
  siteId: string,
  kind: "Printed labels" | "Copied link",
  now: Date = new Date()
): Promise<string> {
  const response = await globalThis.fetch(linksPath(siteId), {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: `${kind} ${dateFormat.format(now)}`,
    }),
  })
  if (!response.ok) throw new Error(`Share link failed: ${response.status}`)
  track("Share link created", {})
  const body: unknown = await response.json()
  return urlOf(body)
}
