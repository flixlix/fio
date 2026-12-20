import { createId, sameContent } from "@workspace/core"
import type { Site, SiteRepository } from "@workspace/core"
import type { ApiClient } from "./api"
import { ApiError } from "./api-error"
import { OfflineError } from "./errors"

export type AdoptOutcome = "copied" | "already-synced" | "kept-both" | "kept"

export type AdoptReport = {
  sites: { id: string; name: string; outcome: AdoptOutcome }[]
  offline: boolean
}

export type AdoptOptions = {
  api: ApiClient
  local: SiteRepository
  newId?: () => string
}

const idTaken = 409

export const deviceSuffix = " (from this device)"

async function createUnderNewId(
  options: AdoptOptions,
  site: Site,
  name: string
): Promise<void> {
  const id = options.newId?.() ?? createId("site")
  await options.api.createSite({ ...site, id, name })
}

async function create(options: AdoptOptions, site: Site): Promise<void> {
  try {
    await options.api.createSite(site)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== idTaken) throw error
    await createUnderNewId(options, site, site.name)
  }
}

async function adoptSite(
  options: AdoptOptions,
  site: Site
): Promise<AdoptOutcome> {
  const account = await options.api.listSites()
  const member = account.some((s) => s.id === site.id)
  const remote = member ? await options.api.getSite(site.id) : null
  if (remote && sameContent(remote, site)) return "already-synced"
  if (remote) {
    await createUnderNewId(options, site, `${site.name}${deviceSuffix}`)
    return "kept-both"
  }
  await create(options, site)
  return "copied"
}

async function tryAdopt(
  options: AdoptOptions,
  site: Site
): Promise<AdoptOutcome | "offline"> {
  try {
    const outcome = await adoptSite(options, site)
    await options.local.remove(site.id)
    return outcome
  } catch (error) {
    if (error instanceof OfflineError) return "offline"
    if (error instanceof ApiError) return "kept"
    throw error
  }
}

async function adoptEach(
  options: AdoptOptions,
  ids: string[],
  report: AdoptReport
): Promise<AdoptReport> {
  const [id, ...rest] = ids
  if (typeof id !== "string") return report
  const site = await options.local.get(id)
  if (!site) return adoptEach(options, rest, report)
  const outcome = await tryAdopt(options, site)
  if (outcome === "offline") return { ...report, offline: true }
  const entry = { id: site.id, name: site.name, outcome }
  return adoptEach(options, rest, {
    ...report,
    sites: [...report.sites, entry],
  })
}

export async function adoptLocalSites(
  options: AdoptOptions
): Promise<AdoptReport> {
  const summaries = await options.local.list()
  const report = await adoptEach(
    options,
    summaries.map((s) => s.id),
    { sites: [], offline: false }
  )
  return report
}
