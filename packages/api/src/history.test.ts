import { newSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { alice, bob, createHarness } from "./testing"

const pgliteTestTimeout = 30_000

async function editedSite() {
  const harness = await createHarness()
  const site = newSite("Home")
  await harness.call(alice, { method: "POST", path: "/sites", body: site })
  await harness.call(alice, {
    method: "PUT",
    path: `/sites/${site.id}`,
    body: { ...site, name: "Flat" },
  })
  return { ...harness, path: `/sites/${site.id}` }
}

describe("history API", { timeout: pgliteTestTimeout }, () => {
  it("lists changes and goes back", async () => {
    const { call, path } = await editedSite()
    const restored = await call(alice, {
      method: "POST",
      path: `${path}/restore`,
      body: { version: 1 },
    })
    await expect(restored.json()).resolves.toMatchObject({
      name: "Home",
      version: 3,
    })
    const history = await call(alice, {
      method: "GET",
      path: `${path}/history`,
    })
    await expect(history.json()).resolves.toMatchObject({
      entries: [
        { version: 3, kind: "restore", restored: { version: 1 } },
        { version: 2, actor: { id: alice.id, name: "Alice" } },
        { version: 1, kind: "start" },
      ],
      next: null,
    })
  })

  it("hides both from people who are not members", async () => {
    const { call, path } = await editedSite()
    const history = await call(bob, { method: "GET", path: `${path}/history` })
    const restore = await call(bob, {
      method: "POST",
      path: `${path}/restore`,
      body: { version: 1 },
    })
    expect([history.status, restore.status]).toStrictEqual([404, 404])
  })

  it("answers 404 for a version that was never saved", async () => {
    const { call, path } = await editedSite()
    const response = await call(alice, {
      method: "POST",
      path: `${path}/restore`,
      body: { version: 99 },
    })
    expect(response.status).toBe(404)
  })
})
