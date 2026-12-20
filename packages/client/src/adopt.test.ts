import { createLocalStorageRepository, newSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { adoptLocalSites } from "./adopt"
import { createClientHarness, memoryStorage } from "./testing"

const pgliteTestTimeout = 30_000

async function setup() {
  const harness = await createClientHarness()
  const local = createLocalStorageRepository({ storage: memoryStorage() })
  let counter = 0
  const newId = () => {
    counter += 1
    return `site_new${String(counter)}`
  }
  const adopt = async () => {
    const report = await adoptLocalSites({ api: harness.api, local, newId })
    return report
  }
  return { ...harness, local, adopt }
}

async function accountNames(repository: {
  list: () => Promise<{ name: string }[]>
}) {
  const list = await repository.list()
  return list.map((s) => s.name).toSorted()
}

describe(
  "adopting local sites on sign-in",
  { timeout: pgliteTestTimeout },
  () => {
    it("copies local sites next to the ones the account already has", async () => {
      const { repository, local, adopt } = await setup()
      await repository.save(newSite("Office"))
      const garage = await local.save(newSite("Garage"))
      const report = await adopt()
      expect(report).toStrictEqual({
        offline: false,
        sites: [{ id: garage.id, name: "Garage", outcome: "copied" }],
      })
      await expect(accountNames(repository)).resolves.toStrictEqual([
        "Garage",
        "Office",
      ])
      await expect(repository.get(garage.id)).resolves.toMatchObject({
        name: "Garage",
        panels: garage.panels,
      })
      await expect(local.list()).resolves.toStrictEqual([])
    })

    it("drops the local copy when the account has the same site", async () => {
      const { repository, local, adopt } = await setup()
      const site = await repository.save(newSite("Home"))
      await local.save(site)
      const report = await adopt()
      expect(report.sites).toMatchObject([{ outcome: "already-synced" }])
      await expect(accountNames(repository)).resolves.toStrictEqual(["Home"])
      await expect(local.list()).resolves.toStrictEqual([])
    })

    it("keeps both when the same site differs on each side", async () => {
      const { repository, local, adopt } = await setup()
      const site = await repository.save(newSite("Home"))
      await local.save({ ...site, name: "Home edited offline" })
      const report = await adopt()
      expect(report.sites).toMatchObject([{ outcome: "kept-both" }])
      await expect(accountNames(repository)).resolves.toStrictEqual([
        "Home",
        "Home edited offline (from this device)",
      ])
      await expect(repository.get("site_new1")).resolves.not.toBeNull()
    })

    it("gives a new id when another account owns the local site's id", async () => {
      const { repository, local, adopt, strangerApi } = await setup()
      const site = newSite("Shared id")
      await strangerApi.createSite(site)
      await local.save(site)
      const report = await adopt()
      expect(report.sites).toMatchObject([{ outcome: "copied" }])
      await expect(repository.list()).resolves.toMatchObject([
        { id: "site_new1", name: "Shared id" },
      ])
      await expect(strangerApi.listSites()).resolves.toHaveLength(1)
    })

    it("keeps local sites while offline and finishes later", async () => {
      const { repository, local, adopt, network } = await setup()
      await local.save(newSite("Basement"))
      network.online = false
      await expect(adopt()).resolves.toStrictEqual({ offline: true, sites: [] })
      await expect(local.list()).resolves.toHaveLength(1)
      network.online = true
      await expect(adopt()).resolves.toMatchObject({
        offline: false,
        sites: [{ outcome: "copied" }],
      })
      await expect(accountNames(repository)).resolves.toStrictEqual([
        "Basement",
      ])
    })

    it("runs again without copying twice", async () => {
      const { repository, local, adopt } = await setup()
      await local.save(newSite("Garage"))
      await adopt()
      await expect(adopt()).resolves.toStrictEqual({
        offline: false,
        sites: [],
      })
      await expect(accountNames(repository)).resolves.toStrictEqual(["Garage"])
    })
  }
)
