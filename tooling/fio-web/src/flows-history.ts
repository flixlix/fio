import type { Page } from "playwright-core"

import { fixedTime } from "./browser"
import { site, viewer } from "./flow-paths"
import type { Flow } from "./types"

const hourMs = 3_600_000
const stampPattern = /"createdAt":"[^"]+"/gu

async function fixTimes(page: Page) {
  await page.route(/\/history(?:\?|$)/u, async (route) => {
    if (route.request().resourceType() === "document") {
      await route.continue()
      return
    }
    const response = await route.fetch()
    let age = 0
    const text = await response.text()
    const body = text.replaceAll(stampPattern, () => {
      age += 1
      const at = new Date(fixedTime.getTime() - age * hourMs)
      return `"createdAt":"${at.toISOString()}"`
    })
    await route.fulfill({ response, body })
  })
}

async function relabel(page: Page, code: string, label: string) {
  const { origin } = new URL(page.url())
  const path = `${origin}/api/v1/sites/${site}`
  const current = await page.request.get(path)
  const text = await current.text()
  const pattern = new RegExp(`("code":"${code}"[^{}]*?"label":")[^"]*`, "u")
  const saved = await page.request.put(path, {
    data: text.replace(pattern, `$1${label}`),
    headers: { origin, "content-type": "application/json" },
  })
  if (!saved.ok()) throw new Error(`Saving answered ${String(saved.status())}`)
}

export const historyFlows: readonly Flow[] = [
  {
    name: "history",
    summary: "See what changed, then go back to before it (needs --db)",
    variants: "all",
    needsDb: true,
    signedIn: true,
    run: async ({ page, visit, capture }) => {
      await visit("/")
      await relabel(page, "F3", "Garden shed")
      await fixTimes(page)
      await visit(`${viewer}/history`)
      const back = page.getByRole("button", { name: /^Go back to/u })
      await back.first().waitFor()
      await capture("history")
      await back.last().click()
      const dialog = page.getByRole("alertdialog")
      await dialog.waitFor()
      await capture("history-go-back")
      await dialog.getByRole("button", { name: "Go back" }).click()
      await page
        .getByText(/^Went back to/u)
        .first()
        .waitFor()
      await capture("history-went-back")
      await page.getByRole("button", { name: "Undo", exact: true }).click()
      await page
        .getByRole("listitem")
        .filter({ hasText: "Now" })
        .filter({ hasText: "Garden shed" })
        .first()
        .waitFor()
    },
  },
]
