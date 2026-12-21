import { describe, expect, it } from "vite-plus/test"
import { SiteNotFoundError } from "./repository"
import { createSeedSite } from "./seed"
import { SiteNameError, canDeleteSite, renameSite } from "./site-manage"
import { createMemoryRepository } from "./stores"
import { fixedNow } from "./testing"

async function seeded() {
  const repo = createMemoryRepository([], { now: fixedNow })
  const site = await repo.save(createSeedSite())
  return { repo, site }
}

describe("renaming a site", () => {
  it("stores the trimmed name as a new version", async () => {
    const { repo, site } = await seeded()
    const renamed = await renameSite(repo, site.id, "  Holiday flat ")
    expect(renamed).toMatchObject({ name: "Holiday flat", version: 2 })
    await expect(repo.list()).resolves.toMatchObject([
      { id: site.id, name: "Holiday flat" },
    ])
  })

  it("keeps the version when the name is unchanged", async () => {
    const { repo, site } = await seeded()
    const same = await renameSite(repo, site.id, site.name)
    expect(same.version).toBe(site.version)
  })

  it("refuses an empty name", async () => {
    const { repo, site } = await seeded()
    await expect(renameSite(repo, site.id, "   ")).rejects.toThrow(
      SiteNameError
    )
    await expect(repo.get(site.id)).resolves.toMatchObject({
      name: site.name,
    })
  })

  it("reports a site that is gone", async () => {
    const { repo } = await seeded()
    await expect(renameSite(repo, "site_missing", "Flat")).rejects.toThrow(
      SiteNotFoundError
    )
  })
})

describe("who can delete a site", () => {
  it("lets owners and local sites delete, not editors", () => {
    expect(canDeleteSite({ role: "owner" })).toBe(true)
    expect(canDeleteSite({})).toBe(true)
    expect(canDeleteSite({ role: "editor" })).toBe(false)
  })
})
