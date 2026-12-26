import { newSite } from "@workspace/core"
import type { RepositoryEvent } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { OfflineError } from "./errors"
import { createClientHarness } from "./testing"

const pgliteTestTimeout = 30_000

async function renamedSite() {
  const harness = await createClientHarness()
  const site = await harness.repository.save(newSite("Home"))
  await harness.repository.push(site.id, [
    { type: "site.rename", name: "Flat" },
  ])
  return { ...harness, site }
}

describe("history on the client", { timeout: pgliteTestTimeout }, () => {
  it("goes back, tells listeners why and shows it offline too", async () => {
    const { repository, network, site } = await renamedSite()
    const events: RepositoryEvent[] = []
    repository.subscribe((event) => {
      events.push(event)
    })
    await repository.restore(site.id, 1)
    expect(events).toMatchObject([
      { type: "saved", restored: true, site: { name: "Home", version: 3 } },
    ])
    network.online = false
    await expect(repository.get(site.id)).resolves.toMatchObject({
      name: "Home",
    })
  })

  it("lists edits that were waiting for a connection", async () => {
    const { repository, network, site } = await renamedSite()
    network.online = false
    await repository.push(site.id, [{ type: "site.rename", name: "Loft" }])
    network.online = true
    await expect(repository.history(site.id, null)).resolves.toMatchObject({
      entries: [
        { changes: ["Renamed the home from “Home” to “Loft”"] },
        { kind: "start" },
      ],
      next: null,
    })
  })

  it("does not go back while edits are still waiting", async () => {
    const { repository, network, site } = await renamedSite()
    network.online = false
    await repository.push(site.id, [{ type: "site.rename", name: "Loft" }])
    await expect(repository.restore(site.id, 1)).rejects.toThrow(OfflineError)
    expect(repository.pending()).toBe(1)
  })
})
