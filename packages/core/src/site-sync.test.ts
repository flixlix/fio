import { describe, expect, it } from "vite-plus/test"
import type { ApplyOpsInput, SiteRepository } from "./repository"
import type { Site } from "./schema"
import { applyOps } from "./ops"
import { createSeedSite } from "./seed"
import type { SiteSyncer, SyncView } from "./site-sync"
import { createSiteSyncer } from "./site-sync"
import { createMemoryRepository } from "./stores"
import { must } from "./testing"

type Harness = {
  repo: SiteRepository
  sent: ApplyOpsInput[]
  view: SyncView & { site: Site; overwrites: string[] }
  sync: SiteSyncer
}

function harness(): Harness {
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

function sentTypes(sent: readonly ApplyOpsInput[]): string[][] {
  return sent.map((input) => input.ops.map((op) => op.type))
}

function withLabel(site: Site, index: number, label: string): Site {
  const next = structuredClone(site)
  const module = must(next.panels[0]?.modules[index])
  module.label = label
  return next
}

function labelOf(site: Site | null, index: number): string {
  return must(site?.panels[0]?.modules[index]).label
}

async function otherClientLabels(h: Harness, index: number, label: string) {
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

describe("site sync", () => {
  it("sends only the change as ops", async () => {
    const h = harness()
    h.view.site = withLabel(h.view.site, 3, "Shed")
    await h.sync.sync()
    expect(sentTypes(h.sent)).toStrictEqual([["module.update"]])
    expect(labelOf(await h.repo.get(h.view.site.id), 3)).toBe("Shed")
  })

  it("merges edits made on another device", async () => {
    const h = harness()
    await otherClientLabels(h, 4, "Garage")
    h.view.site = withLabel(h.view.site, 3, "Shed")
    await h.sync.sync()
    expect([labelOf(h.view.site, 3), labelOf(h.view.site, 4)]).toStrictEqual([
      "Shed",
      "Garage",
    ])
    expect(h.view.overwrites).toStrictEqual([])
  })

  it("shows the server version on conflict", async () => {
    const h = harness()
    const server = must(await h.repo.get(h.view.site.id))
    const panel = must(server.panels[0])
    const moduleId = must(panel.modules[3]).id
    await h.repo.applyOps(server.id, {
      baseVersion: server.version,
      clientMutationId: "other-remove",
      ops: [
        { type: "module.remove", panelId: panel.id, moduleIds: [moduleId] },
      ],
    })
    h.view.site = withLabel(h.view.site, 3, "Shed")
    await h.sync.sync()
    expect(h.view.overwrites).toStrictEqual(["conflict"])
    expect(
      h.view.site.panels[0]?.modules.filter((m) => m.id === moduleId)
    ).toStrictEqual([])
  })

  it("keeps unsent edits when a remote version arrives", async () => {
    const h = harness()
    await otherClientLabels(h, 4, "Garage")
    h.view.site = withLabel(h.view.site, 3, "Shed")
    h.sync.receive(must(await h.repo.get(h.view.site.id)))
    expect([labelOf(h.view.site, 3), labelOf(h.view.site, 4)]).toStrictEqual([
      "Shed",
      "Garage",
    ])
    expect(h.view.overwrites).toStrictEqual(["remote"])
  })

  it("keeps edits made while a sync is in flight", async () => {
    const h = harness()
    h.view.site = withLabel(h.view.site, 3, "Shed")
    const pending = h.sync.sync()
    h.view.site = withLabel(h.view.site, 5, "Porch")
    await pending
    await h.sync.sync()
    const server = await h.repo.get(h.view.site.id)
    expect([labelOf(server, 3), labelOf(server, 5)]).toStrictEqual([
      "Shed",
      "Porch",
    ])
  })

  it("shows a rejected offline change and keeps later edits", async () => {
    const h = harness()
    const queued: ApplyOpsInput[] = []
    const offline = createSiteSyncer({
      repository: () => ({
        ...h.repo,
        applyOps: async (_siteId, input) => {
          queued.push(input)
          const site = applyOps(h.view.site, input.ops)
          await Promise.resolve()
          return { site, version: site.version }
        },
      }),
      view: h.view,
      base: h.view.site,
    })
    h.view.site = withLabel(h.view.site, 3, "Shed")
    await offline.sync()
    h.view.site = withLabel(h.view.site, 5, "Porch")
    await otherClientLabels(h, 4, "Garage")
    const server = must(await h.repo.get(h.view.site.id))
    offline.reject({
      siteId: server.id,
      clientMutationId: must(queued[0]).clientMutationId,
      server,
    })
    offline.receive(server)
    expect(h.view.overwrites).toStrictEqual(["conflict"])
    expect([3, 4, 5].map((index) => labelOf(h.view.site, index))).toStrictEqual(
      [labelOf(createSeedSite(), 3), "Garage", "Porch"]
    )
  })

  it("waits for queued changes before taking a remote version", async () => {
    const h = harness()
    let pending = 1
    const waiting = createSiteSyncer({
      repository: () => h.repo,
      view: h.view,
      base: h.view.site,
      settled: () => pending === 0,
    })
    await otherClientLabels(h, 4, "Garage")
    const server = must(await h.repo.get(h.view.site.id))
    waiting.receive(server)
    pending = 0
    waiting.receive(server)
    expect(h.view.overwrites).toStrictEqual(["remote"])
  })

  it("leaves the change it is sending to the direct result", async () => {
    const h = harness()
    const server = must(await h.repo.get(h.view.site.id))
    const rejecting = createSiteSyncer({
      repository: () => ({
        ...h.repo,
        applyOps: async (siteId, input) => {
          rejecting.reject({
            siteId,
            clientMutationId: input.clientMutationId,
            server,
          })
          await Promise.resolve()
          return {
            conflict: { version: server.version, site: server, error: "gone" },
          }
        },
      }),
      view: h.view,
      base: h.view.site,
    })
    h.view.site = withLabel(h.view.site, 3, "Shed")
    await rejecting.sync()
    rejecting.receive(server)
    expect(h.view.overwrites).toStrictEqual(["conflict"])
  })
})
