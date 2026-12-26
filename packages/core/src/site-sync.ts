import { DiffError, diffSites, sameContent } from "./diff"
import { OpError } from "./op-types"
import type { Op } from "./op-types"
import { applyOps } from "./ops"
import type { SiteRepository } from "./repository"
import type { Site } from "./schema"

export type OverwriteReason = "conflict" | "remote" | "restored"

export type SyncView = {
  current: () => Site
  adopt: (site: Site) => void
  overwrite: (site: Site, reason: OverwriteReason) => void
}

export type SiteSyncerOptions = {
  repository: () => SiteRepository
  view: SyncView
  base: Site
  newId?: () => string
  settled?: () => boolean
}

export type RejectedChange = {
  siteId: string
  clientMutationId: string
  server: Site
}

export type SiteSyncer = {
  sync: () => Promise<void>
  receive: (site: Site, reason?: OverwriteReason) => void
  reject: (change: RejectedChange) => void
  base: () => Site
}

function rebase(server: Site, from: Site, to: Site): Site {
  try {
    return applyOps(server, diffSites(from, to))
  } catch (error) {
    if (error instanceof OpError || error instanceof DiffError) return server
    throw error
  }
}

function tryDiff(from: Site, to: Site): Op[] | null {
  try {
    return diffSites(from, to)
  } catch (error) {
    if (error instanceof DiffError) return null
    throw error
  }
}

type State = {
  base: Site
  busy: boolean
  inFlight: string | null
  rejected: boolean
  tail: Promise<boolean>
}

async function pushOnce(state: State, options: SiteSyncerOptions) {
  const sent = options.view.current()
  const repository = options.repository()
  const ops = tryDiff(state.base, sent)
  if (ops === null) {
    state.base = await repository.save(sent)
    return
  }
  if (ops.length === 0) return
  const newId = options.newId ?? (() => crypto.randomUUID())
  const clientMutationId = newId()
  state.inFlight = clientMutationId
  const result = await repository.applyOps(sent.id, {
    baseVersion: state.base.version,
    ops,
    clientMutationId,
  })
  if ("conflict" in result) {
    state.base = result.conflict.site
    options.view.overwrite(result.conflict.site, "conflict")
    return
  }
  state.base = result.site
  const current = options.view.current()
  const merged = rebase(result.site, sent, current)
  if (!sameContent(merged, current)) options.view.adopt(merged)
}

function receiveSite(
  state: State,
  options: SiteSyncerOptions,
  { site, cause }: { site: Site; cause: OverwriteReason }
) {
  if (state.busy || site.id !== state.base.id) return
  if (options.settled?.() === false) return
  const reason = state.rejected ? "conflict" : cause
  state.rejected = false
  if (sameContent(site, state.base)) {
    state.base = site
    return
  }
  const current = options.view.current()
  const merged = rebase(site, state.base, current)
  state.base = site
  if (!sameContent(merged, current)) options.view.overwrite(merged, reason)
}

function rejectChange(state: State, change: RejectedChange) {
  if (change.siteId !== state.base.id) return
  if (change.clientMutationId === state.inFlight) return
  state.rejected = true
}

export function createSiteSyncer(options: SiteSyncerOptions): SiteSyncer {
  const state: State = {
    base: options.base,
    busy: false,
    inFlight: null,
    rejected: false,
    tail: Promise.resolve(true),
  }
  const run = async () => {
    state.busy = true
    try {
      await pushOnce(state, options)
    } finally {
      state.busy = false
      state.inFlight = null
    }
  }
  return {
    sync: async () => {
      const previous = state.tail
      const { promise, resolve } = Promise.withResolvers<boolean>()
      state.tail = promise
      await previous
      try {
        await run()
      } finally {
        resolve(true)
      }
    },
    receive: (site, reason = "remote") => {
      receiveSite(state, options, { site, cause: reason })
    },
    reject: (change) => {
      rejectChange(state, change)
    },
    base: () => state.base,
  }
}
