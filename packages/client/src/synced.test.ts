import { newSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { createClientHarness } from "./testing"

const pgliteTestTimeout = 30_000

const rename = (name: string) => [{ type: "site.rename", name }] as const

async function withSite() {
  const harness = await createClientHarness()
  const site = await harness.repository.save(newSite("Home"))
  return { ...harness, site }
}

describe("synced repository", { timeout: pgliteTestTimeout }, () => {
  it("creates a site on the server through save", async () => {
    const { repository, site } = await withSite()
    await expect(repository.list()).resolves.toMatchObject([
      { id: site.id, version: 1 },
    ])
    expect(repository.pending()).toBe(0)
  })

  it("pushes ops and returns the server's version", async () => {
    const { repository, site } = await withSite()
    const result = await repository.push(site.id, [...rename("Flat")])
    expect(result).toMatchObject({ version: 2, site: { name: "Flat" } })
  })

  it("queues ops while offline, shows them locally and sends them later", async () => {
    const { repository, network, site } = await withSite()
    await repository.get(site.id)
    network.online = false
    await repository.push(site.id, [...rename("Offline edit")])
    expect(repository.pending()).toBe(1)
    await expect(repository.get(site.id)).resolves.toMatchObject({
      name: "Offline edit",
    })
    await expect(repository.list()).resolves.toMatchObject([{ id: site.id }])
    network.online = true
    await repository.flush()
    expect(repository.pending()).toBe(0)
    await expect(repository.get(site.id)).resolves.toMatchObject({
      name: "Offline edit",
      version: 2,
    })
  })

  it("reports a conflict and drops the op that no longer applies", async () => {
    const { repository, site } = await withSite()
    const result = await repository.push(site.id, [
      { type: "room.rename", roomId: "gone", name: "X" },
    ])
    expect(result).toMatchObject({ conflict: { version: 1 } })
    expect(repository.pending()).toBe(0)
  })

  it("keeps whole-site saves made offline and replays them", async () => {
    const { repository, network, site } = await withSite()
    network.online = false
    await repository.save({ ...site, name: "Saved offline" })
    network.online = true
    await repository.flush()
    await expect(repository.get(site.id)).resolves.toMatchObject({
      name: "Saved offline",
      version: 2,
    })
  })

  it("emits events and removes sites", async () => {
    const { repository, site } = await withSite()
    const events: string[] = []
    repository.subscribe((event) => {
      events.push(event.type)
    })
    await repository.remove(site.id)
    expect(events).toStrictEqual(["removed"])
    await expect(repository.get(site.id)).resolves.toBeNull()
  })

  it("lists the member's role", async () => {
    const { repository, site } = await withSite()
    await expect(repository.list()).resolves.toMatchObject([
      { id: site.id, role: "owner" },
    ])
  })

  it("leaves a site and forgets it locally", async () => {
    const { repository, site } = await withSite()
    await repository.get(site.id)
    await repository.leave(site.id, "u1")
    await expect(repository.list()).resolves.toStrictEqual([])
    await expect(repository.get(site.id)).resolves.toBeNull()
  })

  it("keeps the site when leaving fails", async () => {
    const { repository, site } = await withSite()
    await expect(repository.leave(site.id, "u3")).rejects.toThrow(
      "Member not found"
    )
    await expect(repository.list()).resolves.toMatchObject([{ id: site.id }])
  })
})

describe("background conflicts", { timeout: pgliteTestTimeout }, () => {
  it("tells listeners when a queued op is rejected after reconnecting", async () => {
    const { repository, network, site } = await withSite()
    const conflicts: string[] = []
    repository.onConflict((conflict) => {
      conflicts.push(`${conflict.siteId}:${conflict.clientMutationId}`)
    })
    await repository.get(site.id)
    network.online = false
    await repository.push(site.id, [
      { type: "room.rename", roomId: "gone", name: "X" },
    ])
    network.online = true
    await repository.flush()
    expect(conflicts).toStrictEqual([`${site.id}:m1`])
    expect(repository.pending()).toBe(0)
  })
})
