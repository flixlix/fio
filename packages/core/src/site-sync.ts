import { DiffError, diffSites, sameContent } from "./diff"
import { OpError } from "./op-types"
import type { Op } from "./op-types"
import { applyOps } from "./ops"
import type { SiteRepository } from "./repository"
import type { Site } from "./schema"

export type SyncView = {
  current: () => Site
  adopt: (site: Site) => void
  overwrite: (site: Site, reason: "conflict" | "remote") => void
}

export type SiteSyncerOptions = {
  repository: () => SiteRepository
  view: SyncView
  base: Site
  newId?: () => string
}

export type SiteSyncer = {
  sync: () => Promise<void>
  receive: (site: Site) => void
  reject: (site: Site) => void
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

type State = { base: Site; busy: boolean; tail: Promise<boolean> }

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
  const result = await repository.applyOps(sent.id, {
    baseVersion: state.base.version,
    ops,
    clientMutationId: newId(),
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

type Incoming = { site: Site; reason: "conflict" | "remote" }

function receiveSite(
  state: State,
  options: SiteSyncerOptions,
  { site, reason }: Incoming
) {
  if (state.busy || site.id !== state.base.id) return
  if (sameContent(site, state.base)) {
    state.base = site
    return
  }
  const current = options.view.current()
  const merged = rebase(site, state.base, current)
  state.base = site
  if (!sameContent(merged, current)) options.view.overwrite(merged, reason)
}

export function createSiteSyncer(options: SiteSyncerOptions): SiteSyncer {
  const state: State = {
    base: options.base,
    busy: false,
    tail: Promise.resolve(true),
  }
  const run = async () => {
    state.busy = true
    try {
      await pushOnce(state, options)
    } finally {
      state.busy = false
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
    receive: (site) => {
      receiveSite(state, options, { site, reason: "remote" })
    },
    reject: (site) => {
      receiveSite(state, options, { site, reason: "conflict" })
    },
    base: () => state.base,
  }
}
