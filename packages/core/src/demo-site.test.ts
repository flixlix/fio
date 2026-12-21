import { describe, expect, it } from "vite-plus/test"
import { DEMO_SITE_ID, listSitesWithDemo, readSiteWithDemo } from "./demo-site"
import type { SiteRepository } from "./repository"
import { createSeedSite } from "./seed"
import { createMemoryRepository } from "./stores"
import { fixedNow } from "./testing"

function watched(repository: SiteRepository) {
  const asked: string[] = []
  const spy: SiteRepository = {
    ...repository,
    get: async (id) => {
      asked.push(id)
      const site = await repository.get(id)
      return site
    },
  }
  return { spy, asked }
}

describe("demo site", () => {
  it("serves the example without asking the repository for it", async () => {
    const { spy, asked } = watched(
      createMemoryRepository([], { now: fixedNow })
    )
    const site = await readSiteWithDemo(spy, DEMO_SITE_ID)
    expect(site).toMatchObject({
      id: DEMO_SITE_ID,
      name: createSeedSite().name,
    })
    expect(asked).toStrictEqual([])
  })

  it("reads a saved demo from the repository", async () => {
    const repository = createMemoryRepository([], { now: fixedNow })
    await repository.save({
      ...createSeedSite(),
      id: DEMO_SITE_ID,
      name: "Mine",
    })
    const { spy, asked } = watched(repository)
    await expect(readSiteWithDemo(spy, DEMO_SITE_ID)).resolves.toMatchObject({
      name: "Mine",
    })
    expect(asked).toStrictEqual([DEMO_SITE_ID])
  })

  it("reads other sites from the repository", async () => {
    const { spy, asked } = watched(
      createMemoryRepository([], { now: fixedNow })
    )
    await expect(readSiteWithDemo(spy, "missing")).resolves.toBeNull()
    expect(asked).toStrictEqual(["missing"])
  })

  it("lists the example once, after the saved sites", async () => {
    const repository = createMemoryRepository([], { now: fixedNow })
    const saved = await repository.save(createSeedSite())
    const listed = await listSitesWithDemo(repository)
    expect(listed.map((s) => s.id)).toStrictEqual([saved.id, DEMO_SITE_ID])
    await repository.save({ ...createSeedSite(), id: DEMO_SITE_ID })
    const again = await listSitesWithDemo(repository)
    expect(again.filter((s) => s.id === DEMO_SITE_ID)).toHaveLength(1)
  })
})
