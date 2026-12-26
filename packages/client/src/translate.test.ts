import { describe, expect, it } from "vite-plus/test"
import { createClientHarness } from "./testing"

const pgliteTestTimeout = 30_000

async function namesTheLanguage(labels: string[], language: string) {
  await Promise.resolve()
  const translated = labels.map((label) => `${label} (${language})`)
  return { status: "translated" as const, labels: translated }
}

describe("translating labels", { timeout: pgliteTestTimeout }, () => {
  it("pairs each label with its translation", async () => {
    const { api } = await createClientHarness(namesTheLanguage)
    await expect(
      api.translateLabels("en", ["sala", "cozinha"])
    ).resolves.toStrictEqual(
      new Map([
        ["sala", "sala (en)"],
        ["cozinha", "cozinha (en)"],
      ])
    )
  })

  it("keeps the server's own words for why it failed", async () => {
    const { api } = await createClientHarness()
    await expect(api.translateLabels("en", ["sala"])).rejects.toMatchObject({
      status: 503,
      message: "Translating isn’t turned on yet.",
    })
  })
})
