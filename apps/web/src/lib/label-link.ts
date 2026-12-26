import { z } from "zod"

import {
  createShareLink,
  listShareLinks,
  shareLinkState,
} from "@/lib/share-links"

const storedSchema = z.object({ id: z.string(), url: z.string() })

function keyOf(siteId: string): string {
  return `fio:remote:label-link:${siteId}`
}

function readStored(siteId: string) {
  try {
    const text = globalThis.localStorage.getItem(keyOf(siteId))
    return storedSchema.safeParse(JSON.parse(text ?? "null")).data ?? null
  } catch {
    return null
  }
}

function remember(siteId: string, link: z.infer<typeof storedSchema>): boolean {
  try {
    globalThis.localStorage.setItem(keyOf(siteId), JSON.stringify(link))
    return true
  } catch {
    return false
  }
}

export async function labelLinkUrl(siteId: string): Promise<string> {
  const stored = readStored(siteId)
  if (stored !== null) {
    const links = await listShareLinks(siteId)
    const link = links.find(({ id }) => id === stored.id)
    if (link && shareLinkState(link) === "active") return stored.url
  }
  const created = await createShareLink(siteId, "Printed labels")
  remember(siteId, created)
  return created.url
}
