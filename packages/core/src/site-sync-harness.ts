import type { ApplyOpsInput, SiteRepository } from "./repository"
import type { Site } from "./schema"
import { createSeedSite } from "./seed"
import type { SiteSyncer, SyncView } from "./site-sync"
import { createSiteSyncer } from "./site-sync"
import { createMemoryRepository } from "./stores"
import { must } from "./testing"

export type Harness = {
  repo: SiteRepository
  sent: ApplyOpsInput[]
  view: SyncView & { site: Site; overwrites: string[] }
  sync: SiteSyncer
}

export function harness(): Harness {
  const site = createSeedSite()
  const repo = createMemoryRepository([site])
  const sent: ApplyOpsInput[] = []
  const recording: SiteRepository = {
    ...repo,
    applyOps: async (siteId, input) => {
      sent.push(input)
      const result = await repo.applyOps(siteId, input)
      return result
    },
  }
  const view = {
    site,
    overwrites: [] as string[],
    current: () => view.site,
    adopt: (next: Site) => {
      view.site = next
    },
    overwrite: (next: Site, reason: string) => {
      view.site = next
      view.overwrites.push(reason)
    },
  }
  const sync = createSiteSyncer({
    repository: () => recording,
    view,
    base: site,
  })
  return { repo, sent, view, sync }
}

export function sentTypes(sent: readonly ApplyOpsInput[]): string[][] {
  return sent.map((input) => input.ops.map((op) => op.type))
}

export function withLabel(site: Site, index: number, label: string): Site {
  const next = structuredClone(site)
  const module = must(next.panels[0]?.modules[index])
  module.label = label
  return next
}

export function labelOf(site: Site | null, index: number): string {
  return must(site?.panels[0]?.modules[index]).label
}

export async function otherClientLabels(
  h: Harness,
  index: number,
  label: string
) {
  const server = must(await h.repo.get(h.view.site.id))
  const panel = must(server.panels[0])
  await h.repo.applyOps(server.id, {
    baseVersion: server.version,
    clientMutationId: `other-${label}`,
    ops: [
      {
        type: "module.update",
        panelId: panel.id,
        moduleId: must(panel.modules[index]).id,
        patch: { label },
      },
    ],
  })
}
