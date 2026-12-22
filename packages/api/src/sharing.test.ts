import { newSite } from "@workspace/core"
import type { Site } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { z } from "zod"
import { alice, bob, createHarness } from "./testing"

const pgliteTestTimeout = 30_000

const createdSchema = z.object({
  id: z.string(),
  token: z.string(),
  url: z.string(),
})

function inviteToken(text?: string): string {
  const match = /\/invite\/(?<token>\w+)/u.exec(String(text))
  return String(match?.groups?.["token"])
}

function withPort(site: Site): Site {
  const [cabinet] = site.cabinets
  if (!cabinet) return site
  return {
    ...site,
    electricianPhone: "+49 30 1234",
    cabinets: [
      {
        ...cabinet,
        ports: [
          { n: 1, roomId: null, jack: "Desk", device: "Camera", poe: true },
        ],
      },
    ],
  }
}

async function withLink(visibility: "full" | "public") {
  const harness = await createHarness()
  const site = withPort(newSite("Home"))
  await harness.call(alice, { method: "POST", path: "/sites", body: site })
  const response = await harness.call(alice, {
    method: "POST",
    path: `/sites/${site.id}/share-links`,
    body: { name: "Label on panel", visibility },
  })
  const link = createdSchema.parse(await response.json())
  return { ...harness, site, link, status: response.status }
}

describe("share links", { timeout: pgliteTestTimeout }, () => {
  it("creates a link whose token opens the site without an account", async () => {
    const { call, link, status } = await withLink("full")
    expect(status).toBe(201)
    expect(link.url).toBe(`https://fio.test/s/${link.token}`)
    const shared = await call(null, {
      method: "GET",
      path: `/shared/${link.token}`,
    })
    expect(shared.headers.get("cache-control")).toContain("s-maxage=60")
    await expect(shared.json()).resolves.toMatchObject({
      visibility: "full",
      site: {
        electricianPhone: "+49 30 1234",
        cabinets: [{ ports: [{ device: "Camera" }] }],
      },
    })
  })

  it("hides device names and the electrician's number on public links", async () => {
    const { call, link } = await withLink("public")
    const shared = await call(null, {
      method: "GET",
      path: `/shared/${link.token}`,
    })
    const body: unknown = await shared.json()
    expect(body).toMatchObject({
      site: { cabinets: [{ ports: [{ device: "", jack: "Desk" }] }] },
    })
    expect(body).not.toHaveProperty("site.electricianPhone")
  })

  it("stops working once revoked", async () => {
    const { call, site, link } = await withLink("full")
    const revoked = await call(alice, {
      method: "DELETE",
      path: `/sites/${site.id}/share-links/${link.id}`,
    })
    expect(revoked.status).toBe(204)
    const shared = await call(null, {
      method: "GET",
      path: `/shared/${link.token}`,
    })
    expect(shared.status).toBe(404)
  })

  it("rejects unknown tokens", async () => {
    const { call } = await createHarness()
    const shared = await call(null, { method: "GET", path: "/shared/nope" })
    expect(shared.status).toBe(404)
  })
})

describe("members", { timeout: pgliteTestTimeout }, () => {
  it("sends the invite as a branded email", async () => {
    const { call, site, outbox } = await withLink("full")
    await call(alice, {
      method: "POST",
      path: `/sites/${site.id}/invites`,
      body: { email: bob.email },
    })
    const token = inviteToken(outbox[0]?.text)
    expect(outbox[0]?.html).toContain(`https://fio.test/invite/${token}`)
    expect(outbox[0]?.html).toContain("https://fio.test/email/logo.png")
  })

  it("invites an editor by email who can then edit", async () => {
    const { call, site, outbox } = await withLink("full")
    const invited = await call(alice, {
      method: "POST",
      path: `/sites/${site.id}/invites`,
      body: { email: bob.email },
    })
    expect(invited.status).toBe(202)
    const token = inviteToken(outbox[0]?.text)
    const accepted = await call(bob, {
      method: "POST",
      path: "/invites/accept",
      body: { token },
    })
    await expect(accepted.json()).resolves.toStrictEqual({ siteId: site.id })
    const members = await call(bob, {
      method: "GET",
      path: `/sites/${site.id}/members`,
    })
    await expect(members.json()).resolves.toHaveLength(2)
    const deleted = await call(bob, {
      method: "DELETE",
      path: `/sites/${site.id}`,
    })
    expect(deleted.status).toBe(403)
  })

  it("refuses an invite meant for someone else", async () => {
    const { call, site, outbox } = await withLink("full")
    await call(alice, {
      method: "POST",
      path: `/sites/${site.id}/invites`,
      body: { email: "carol@example.com" },
    })
    const token = inviteToken(outbox[0]?.text)
    const accepted = await call(bob, {
      method: "POST",
      path: "/invites/accept",
      body: { token },
    })
    expect(accepted.status).toBe(400)
  })
})
