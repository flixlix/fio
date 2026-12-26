import { describe, expect, it } from "vite-plus/test"
import { EXAMPLE_HOME_ID, readExampleHome } from "./example-home"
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

describe("example home", () => {
  it("opens without asking for it or adding it to the person's homes", async () => {
    const { spy, asked } = watched(
      createMemoryRepository([], { now: fixedNow })
    )
    const { site, saved } = await readExampleHome(spy)
    expect(site).toStrictEqual({ ...createSeedSite(), id: EXAMPLE_HOME_ID })
    expect(saved).toBe(false)
    expect(asked).toStrictEqual([])
    await expect(spy.list()).resolves.toStrictEqual([])
  })

  it("opens the person's own copy when they saved one", async () => {
    const repository = createMemoryRepository([], { now: fixedNow })
    await repository.save({
      ...createSeedSite(),
      id: EXAMPLE_HOME_ID,
      name: "Mine",
    })
    await expect(readExampleHome(repository)).resolves.toMatchObject({
      site: { name: "Mine" },
      saved: true,
    })
  })
})
