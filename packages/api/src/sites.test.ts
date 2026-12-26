import { newSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { alice, bob, createHarness } from "./testing"

const pgliteTestTimeout = 30_000

async function withSite() {
  const harness = await createHarness()
  const site = newSite("Home")
  const created = await harness.call(alice, {
    method: "POST",
    path: "/sites",
    body: site,
  })
  return { ...harness, site, created }
}

describe("sites API", { timeout: pgliteTestTimeout }, () => {
  it("requires a session", async () => {
    const { call } = await createHarness()
    const response = await call(null, { method: "GET", path: "/sites" })
    expect(response.status).toBe(401)
  })

  it("creates a site and lists it for its owner only", async () => {
    const { call, site, created } = await withSite()
    expect(created.status).toBe(201)
    const mine = await call(alice, { method: "GET", path: "/sites" })
    await expect(mine.json()).resolves.toMatchObject([
      { id: site.id, role: "owner", version: 1 },
    ])
    const theirs = await call(bob, { method: "GET", path: "/sites" })
    await expect(theirs.json()).resolves.toStrictEqual([])
  })

  it("hides a site from non-members", async () => {
    const { call, site } = await withSite()
    const response = await call(bob, {
      method: "GET",
      path: `/sites/${site.id}`,
    })
    expect(response.status).toBe(404)
  })

  it("returns 304 for an unchanged site", async () => {
    const { call, site } = await withSite()
    const first = await call(alice, {
      method: "GET",
      path: `/sites/${site.id}`,
    })
    const etag = String(first.headers.get("etag"))
    const second = await call(alice, {
      method: "GET",
      path: `/sites/${site.id}`,
      headers: { "if-none-match": etag },
    })
    expect(second.status).toBe(304)
  })

  it("applies ops with the version check and reports conflicts", async () => {
    const { call, site } = await withSite()
    const applied = await call(alice, {
      method: "POST",
      path: `/sites/${site.id}/ops`,
      body: {
        baseVersion: 1,
        ops: [{ type: "site.rename", name: "Flat" }],
        clientMutationId: "m1",
      },
    })
    await expect(applied.json()).resolves.toMatchObject({
      version: 2,
      site: { name: "Flat" },
    })
    const conflict = await call(alice, {
      method: "POST",
      path: `/sites/${site.id}/ops`,
      body: {
        baseVersion: 2,
        ops: [{ type: "room.rename", roomId: "gone", name: "X" }],
        clientMutationId: "m2",
      },
    })
    expect(conflict.status).toBe(409)
    const history = await call(alice, {
      method: "GET",
      path: `/sites/${site.id}/history`,
    })
    await expect(history.json()).resolves.toMatchObject({
      entries: [{ version: 2 }, { version: 1 }],
    })
  })

  it("rejects ops that do not match the schema", async () => {
    const { call, site } = await withSite()
    const response = await call(alice, {
      method: "POST",
      path: `/sites/${site.id}/ops`,
      body: { baseVersion: 1, ops: [{ type: "nope" }], clientMutationId: "m" },
    })
    expect(response.status).toBe(400)
  })

  it("replaces and deletes a site as its owner", async () => {
    const { call, site } = await withSite()
    const replaced = await call(alice, {
      method: "PUT",
      path: `/sites/${site.id}`,
      body: { ...site, name: "Imported" },
    })
    await expect(replaced.json()).resolves.toMatchObject({
      name: "Imported",
      version: 2,
    })
    const deleted = await call(alice, {
      method: "DELETE",
      path: `/sites/${site.id}`,
    })
    expect(deleted.status).toBe(204)
  })

  it("publishes an OpenAPI document", async () => {
    const { call } = await createHarness()
    const response = await call(null, { method: "GET", path: "/openapi.json" })
    const doc: unknown = await response.json()
    expect(doc).toMatchObject({
      openapi: "3.1.0",
      paths: { "/api/v1/sites/{siteId}/ops": { post: {} } },
    })
  })
})
