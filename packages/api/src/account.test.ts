import { newSite } from "@workspace/core"
import { siteMembers } from "@workspace/db"
import { describe, expect, it } from "vite-plus/test"
import { alice, bob, createHarness } from "./testing"

const pgliteTestTimeout = 30_000

describe("account", { timeout: pgliteTestTimeout }, () => {
  it("previews which sites deleting the account removes or hands over", async () => {
    const { call, db } = await createHarness()
    const alone = newSite("Alone")
    const shared = newSite("Shared")
    await call(alice, { method: "POST", path: "/sites", body: alone })
    await call(alice, { method: "POST", path: "/sites", body: shared })
    await db
      .insert(siteMembers)
      .values({ siteId: shared.id, userId: bob.id, role: "editor" })
    const response = await call(alice, {
      method: "GET",
      path: "/account/deletion-plan",
    })
    await expect(response.json()).resolves.toStrictEqual({
      deleteSites: [{ siteId: alone.id, siteName: "Alone" }],
      handOver: [{ siteId: shared.id, siteName: "Shared", toName: "Bob" }],
    })
  })

  it("asks you to sign in first", async () => {
    const { call } = await createHarness()
    const response = await call(null, {
      method: "GET",
      path: "/account/deletion-plan",
    })
    expect(response.status).toBe(401)
  })
})
