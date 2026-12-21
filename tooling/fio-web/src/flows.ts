import { readFileSync } from "node:fs"

import type { Page } from "playwright-core"

import { account } from "./account"
import type { Flow, FlowContext } from "./types"
import { inSequence } from "./util"

const site = "site_seed"
const viewer = `/s/${site}`

const viewerScreens: readonly (readonly [string, string, RegExp | null])[] = [
  ["site", viewer, null],
  ["panel", `${viewer}/panel`, null],
  ["ports", `${viewer}/ports`, null],
  ["rooms", `${viewer}/rooms`, null],
  ["breaker-f7", `${viewer}/b/F7`, /Switching F7 off/u],
  ["port-3", `${viewer}/p/3`, /Powered over the cable/u],
  ["room-kitchen", `${viewer}/r/kitchen`, null],
]

const crawlLimit = 60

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
  return new URL(url).pathname.replace("/s/", "")
}

const pdfMagic = "%PDF-"

async function openSection(page: Page, name: string) {
  const sections = page.getByRole("navigation", { name: "Edit sections" })
  if (!(await sections.isVisible())) {
    await page.getByRole("button", { name: "Toggle sidebar" }).click()
  }
  await sections.getByRole("link", { name }).click()
  await page.getByRole("heading", { level: 1, name }).waitFor()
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

function localPaths() {
  return [...globalThis.document.querySelectorAll("a[href]")]
    .filter((a) => a instanceof HTMLAnchorElement)
    .filter((a) => a.origin === globalThis.location.origin)
    .map((a) => a.pathname)
}

async function crawl(
  context: FlowContext,
  queue: string[],
  seen: Set<string>
): Promise<void> {
  const [next, ...rest] = queue
  if (typeof next !== "string" || seen.size > crawlLimit) return
  await context.visit(next)
  await context.capture(`crawl${next.replaceAll(/[^\w]+/gu, "-")}`)
  const found = await context.page.evaluate(localPaths)
  const fresh = [...new Set(found)].filter((p) => !seen.has(p))
  for (const p of fresh) seen.add(p)
  await crawl(context, [...rest, ...fresh], seen)
}

export const flows: readonly Flow[] = [
  {
    name: "home",
    summary: "Site list on /",
    variants: "all",
    run: async ({ visit, capture }) => {
      await visit("/")
      await capture("home")
    },
  },
  {
    name: "viewer",
    summary:
      "Viewer pages: site, panel, ports, rooms, a breaker, a port, a room",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await inSequence(viewerScreens, async ([screen, path, ready]) => {
        await visit(path)
        if (ready) {
          await page
            .getByText(ready)
            .filter({ visible: true })
            .first()
            .waitFor()
        }
        await capture(screen)
      })
    },
  },
  {
    name: "find-breaker",
    summary: 'Search "dishwasher" on the viewer and open the breaker',
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(viewer)
      await page.getByRole("searchbox").fill("dishwasher")
      const result = page.getByRole("link", { name: /Switch off F2/u })
      await result.waitFor()
      await capture("find-dishwasher")
      await result.click()
      await page.waitForURL(/item=F2/u)
      await capture("find-dishwasher-open")
    },
  },
  {
    name: "ask",
    summary: "Ask the assistant which breaker feeds the dishwasher",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`${viewer}/ask`)
      await capture("ask")
      const box = page.getByRole("textbox").first()
      await box.fill("Which breaker for the dishwasher?")
      await box.press("Enter")
      await page.getByText("Check with a voltage tester").waitFor()
      await capture("ask-answer")
    },
  },
  {
    name: "setup",
    summary: "Start a new site in the setup flow",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit("/setup")
      await capture("setup")
      await page
        .getByRole("textbox", { name: "What do you call this place?" })
        .fill("Probe flat")
      await page.getByRole("button", { name: "Start setup" }).click()
      await page.waitForURL(/\/setup\/site_/u)
      await capture("setup-started")
    },
  },
  {
    name: "edit-breaker",
    summary: "Open the editor, go to Circuits and relabel a breaker",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}`)
      await capture("edit")
      await openSection(page, "Circuits")
      await capture("edit-circuits")
      const label = page.getByRole("textbox", { name: "Label" })
      await label.fill("Garden office")
      await label.blur()
      await page.getByRole("status").filter({ hasText: "Saved" }).waitFor()
      await capture("edit-relabelled")
    },
  },
  {
    name: "edit-rooms",
    summary:
      "Add a room named like one on another floor, and one already on this floor",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}?tab=rooms`)
      const add = page.getByRole("textbox", {
        name: "Add rooms to Ground floor",
      })
      await add.fill("Office, Kitchen")
      await add.press("Enter")
      await page.getByRole("list", { name: "Rooms on Ground floor" }).waitFor()
      await capture("edit-rooms-added")
    },
  },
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
      await page.getByLabel("Password").fill(account.password)
      await page.getByRole("button", { name: "Sign in", exact: true }).click()
      await page.getByText(`Synced as ${account.email}`).waitFor()
      await capture("signed-in-home")
    },
  },
  {
    name: "synced",
    summary:
      "Signed in: the viewer and editor read site_seed from /api/v1 (needs --db)",
    variants: "all",
    needsDb: true,
    signedIn: true,
    run: async ({ page, visit, capture }) => {
      await visit(viewer)
      await page.getByRole("searchbox").waitFor()
      await capture("synced-site")
      await visit(`/edit/${site}`)
      await page.getByRole("heading", { level: 1, name: "Describe" }).waitFor()
      await capture("synced-edit")
    },
  },
  {
    name: "labels",
    summary: "Open the editor's Data tab and download the labels PDF",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}?tab=data`)
      await capture("data")
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Download labels" }).click(),
      ])
      const file = await download.path()
      const header = readFileSync(file).subarray(0, pdfMagic.length)
      if (download.suggestedFilename() !== "Lindenweg 12 labels.pdf") {
        throw new Error(`Unexpected file ${download.suggestedFilename()}`)
      }
      if (header.toString("latin1") !== pdfMagic) {
        throw new Error("The download is not a PDF")
      }
      await page.getByRole("button", { name: "Download labels" }).waitFor()
      await capture("labels-downloaded")
    },
  },
  {
    name: "share-link",
    summary:
      "Open a share link without an account, then list and revoke links in the editor (needs --db)",
    variants: "all",
    needsDb: true,
    signedIn: true,
    run: async ({ page, visit, capture }) => {
      await visit("/")
      const token = await createShareLink(page, "Label on panel")
      await createShareLink(page, "Electrician")
      await visit(`/edit/${site}?tab=data`)
      const links = page.getByRole("list", { name: "Share links" })
      await links.waitFor()
      await capture("share-links")
      await page
        .getByRole("button", { name: "Revoke Electrician" })
        .first()
        .click()
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Revoke" })
        .click()
      await page.getByText("Revoked Electrician").first().waitFor()
      await links.getByText("Revoked").first().waitFor()
      await capture("share-link-revoked")
      await page.context().clearCookies()
      await visit(`/s/${token}`)
      await page.getByRole("searchbox").waitFor()
      await capture("shared-site")
      await visit(`/s/${token}/panel`)
      await capture("shared-panel")
    },
  },
  {
    name: "crawl",
    summary: "Every page reachable by links from / (phone, light)",
    variants: "phone-light",
    run: async (context) => {
      await crawl(context, ["/"], new Set(["/"]))
    },
  },
]

export function findFlows(names: readonly string[]) {
  const unknown = names.filter((name) => !flows.some((f) => f.name === name))
  if (unknown.length > 0) {
    throw new Error(
      `Unknown flow(s): ${unknown.join(", ")}. Known: ${flows.map((f) => f.name).join(", ")}`
    )
  }
  return flows.filter((f) => names.includes(f.name))
}
