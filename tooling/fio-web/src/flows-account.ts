import type { Page } from "playwright-core"

import { account } from "./account"
import type { Flow } from "./types"
import { example, site, viewer } from "./flow-paths"

async function createShareLink(page: Page, name: string): Promise<string> {
  const response = await page.request.post(
    new URL(`/api/v1/sites/${site}/share-links`, page.url()).toString(),
    { data: { name }, headers: { origin: new URL(page.url()).origin } }
  )
  const body: unknown = await response.json()
  const url =
    typeof body === "object" && body !== null && "url" in body ? body.url : null
  if (!response.ok() || typeof url !== "string") {
    throw new Error(`Creating share link answered ${String(response.status())}`)
  }
  return new URL(url).pathname.split("/").at(-1) ?? ""
}

async function countActiveLinks(page: Page): Promise<number> {
  const response = await page.request.get(
    new URL(`/api/v1/sites/${site}/share-links`, page.url()).toString()
  )
  const links: unknown = await response.json()
  if (!Array.isArray(links)) throw new TypeError("No list of share links")
  return links.filter(
    (link: unknown) =>
      typeof link === "object" &&
      link !== null &&
      "revokedAt" in link &&
      link.revokedAt === null
  ).length
}

function addLocalSite({ from, name }: { from: string; name: string }) {
  const storage = globalThis.localStorage
  const source: unknown = JSON.parse(
    storage.getItem(`fio:site:${from}`) ?? "{}"
  )
  const id = "site_garage"
  const base = typeof source === "object" && source !== null ? source : {}
  const copy = { ...base, id, name }
  storage.setItem(`fio:site:${id}`, JSON.stringify(copy))
  const index: unknown = JSON.parse(storage.getItem("fio:sites") ?? "[]")
  const list: unknown[] = Array.isArray(index) ? index : []
  const summary = {
    id,
    name,
    version: 1,
    updatedAt: "2026-02-01T09:00:00.000Z",
  }
  storage.setItem("fio:sites", JSON.stringify([...list, summary]))
}

export const accountFlows: readonly Flow[] = [
  {
    name: "sign-in",
    summary: "Sign in with email and password (needs --db)",
    variants: "all",
    needsDb: true,
    run: async ({ page, visit, capture }) => {
      await visit("/sign-in")
      await page.evaluate(addLocalSite, { from: site, name: "Garage" })
      await capture("sign-in")
      await page.getByLabel("Email").fill(account.email)
      await page.getByRole("button", { name: "Continue" }).click()
      await page.getByLabel("Password").fill(account.password)
      await page.getByRole("button", { name: "Sign in", exact: true }).click()
      await page.getByText(`Synced as ${account.email}`).waitFor()
      await capture("signed-in-home")
    },
  },
  {
    name: "synced",
    summary:
      "Signed in: the viewer and editor read site_seed from /api/v1, and the example home opens (needs --db)",
    variants: "all",
    needsDb: true,
    signedIn: true,
    run: async ({ page, visit, capture }) => {
      await visit(viewer)
      await page.getByRole("searchbox").waitFor()
      await capture("synced-site")
      await visit(`/edit/${site}`)
      await page.getByRole("button", { name: "Add another panel" }).waitFor()
      await capture("synced-edit")
      await visit(example)
      await capture("synced-example")
      await page.getByRole("searchbox").waitFor()
    },
  },
  {
    name: "share-link",
    summary:
      "Open a share link without an account, then stop sharing in the editor (needs --db)",
    variants: "all",
    needsDb: true,
    signedIn: true,
    run: async ({ page, visit, capture }) => {
      await visit("/")
      const token = await createShareLink(page, "Label on panel")
      await createShareLink(page, "Electrician")
      await visit(`/edit/${site}?tab=data`)
      await page
        .getByRole("button", { name: /^(?:Stop sharing|Revoke Electrician)$/u })
        .first()
        .waitFor()
      await capture("share-links")
      await page.getByRole("button", { name: "Stop sharing" }).click()
      await page.getByRole("alertdialog").waitFor()
      await capture("stop-sharing")
      await page.getByRole("button", { name: "Cancel" }).click()
      await page.context().clearCookies()
      await visit(`/s/${token}`)
      await page.getByRole("searchbox").waitFor()
      await capture("shared-site")
      await visit(`/s/${token}/panel`)
      await capture("shared-panel")
    },
  },
  {
    name: "label-link",
    summary:
      "Download the labels twice, keep one share link for their QR code, then stop sharing (needs --db)",
    variants: "all",
    needsDb: true,
    signedIn: true,
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}?tab=data`)
      const button = page.getByRole("button", { name: "Download labels" })
      const stop = page.getByRole("button", { name: "Stop sharing" })
      await Promise.all([page.waitForEvent("download"), button.click()])
      await stop.waitFor()
      const before = await countActiveLinks(page)
      await visit(`/edit/${site}?tab=data`)
      await Promise.all([page.waitForEvent("download"), button.click()])
      await stop.waitFor()
      if ((await countActiveLinks(page)) !== before) {
        throw new Error("Printing again added a share link")
      }
      await stop.click()
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Stop sharing" })
        .click()
      await page.getByText("Sharing stopped").first().waitFor()
      await stop.waitFor({ state: "detached" })
      if ((await countActiveLinks(page)) !== 0) {
        throw new Error("A share link still works after sharing stopped")
      }
      await capture("label-link")
    },
  },
]
