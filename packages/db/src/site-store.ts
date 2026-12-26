import type { ApplyOpsInput, Site } from "@workspace/core"
import type { Database } from "./client"
import { siteHistory } from "./history-read"
import { restoreSite } from "./history-restore"
import { findSite, listSitesForUser, memberRole } from "./site-read"
import { applySiteOps, createSite, removeSite, replaceSite } from "./site-write"
import type { Actor, WriteContext } from "./site-write"

export type SiteStoreOptions = {
  now?: () => Date
  newMutationId?: () => string
  maxAttempts?: number
}

const defaultAttempts = 5

export function createSiteStore(db: Database, options: SiteStoreOptions = {}) {
  const context: WriteContext = {
    db,
    now: options.now ?? (() => new Date()),
    newMutationId: options.newMutationId ?? (() => crypto.randomUUID()),
    maxAttempts: options.maxAttempts ?? defaultAttempts,
  }
  return {
    get: async (siteId: string) => {
      const site = await findSite(db, siteId)
      return site
    },
    listForUser: async (userId: string) => {
      const list = await listSitesForUser(db, userId)
      return list
    },
    roleOf: async (siteId: string, userId: string) => {
      const role = await memberRole(db, siteId, userId)
      return role
    },
    create: async (site: Site, ownerId: string) => {
      const created = await createSite(context, site, ownerId)
      return created
    },
    replace: async (site: Site, actor: Actor) => {
      const replaced = await replaceSite(context, site, actor)
      return replaced
    },
    applyOps: async (siteId: string, input: ApplyOpsInput, actor: Actor) => {
      const result = await applySiteOps(context, { siteId, input, actor })
      return result
    },
    remove: async (siteId: string) => {
      await removeSite(db, siteId)
    },
    history: async (siteId: string, before: number | null = null) => {
      const page = await siteHistory(db, siteId, before)
      return page
    },
    restore: async (siteId: string, version: number, actor: Actor) => {
      const site = await restoreSite(context, { siteId, version, actor })
      return site
    },
  }
}

export type SiteStore = ReturnType<typeof createSiteStore>
