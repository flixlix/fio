import { describe, expect, it } from "vite-plus/test"

import { withFakeApi } from "./fake-api"
import { harness } from "./testing"

describe("http target", () => {
  it("seeds, lists and queries a site over /api/v1", async () => {
    await withFakeApi(async (url) => {
      const { data } = harness({ FIO_TARGET: url })
      await data(["seed"])
      await expect(data(["list"])).resolves.toMatchObject([{ id: "site_seed" }])
      await expect(
        data(["which", "site_seed", "dishwasher"])
      ).resolves.toMatchObject({
        results: [{ code: "F2" }],
      })
    })
  })

  it("applies ops and reports conflicts", async () => {
    await withFakeApi(async (url) => {
      const { data, json } = harness()
      const target = ["--target", url]
      await data(["seed", "--id", "site_http", ...target])
      await expect(
        data([
          "apply",
          "site_http",
          '{"type":"site.rename","name":"Remote"}',
          ...target,
        ])
      ).resolves.toMatchObject({ site: { name: "Remote" } })
      const conflict = await json([
        "apply",
        "site_http",
        '{"type":"floor.remove","floorId":"x"}',
        ...target,
      ])
      expect(conflict.exitCode).toBe(5)
    })
  })

  it("exits 6 when the app is not running", async () => {
    const { json } = harness({ FIO_TARGET: "http://127.0.0.1:9" })
    const reply = await json(["list"])
    expect(reply).toMatchObject({ exitCode: 6, error: { code: "unavailable" } })
  })
})
