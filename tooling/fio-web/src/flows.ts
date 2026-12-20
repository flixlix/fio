import { readFileSync } from "node:fs"

import { account } from "./account"
import type { Flow, FlowContext } from "./types"
import { inSequence } from "./util"

export const site = "site_seed"
const viewer = `/s/${site}`

const viewerScreens: readonly (readonly [string, string, RegExp | null])[] = [
  ["site", viewer, null],
  ["panel", `${viewer}/panel`, null],
  ["ports", `${viewer}/ports`, null],
  ["rooms", `${viewer}/rooms`, null],
  ["breaker-f7", `${viewer}/b/F7`, /Switch off F7/u],
  ["port-3", `${viewer}/p/3`, /Powered over the cable/u],
  ["room-kitchen", `${viewer}/r/kitchen`, null],
]

const crawlLimit = 60

const pdfMagic = "%PDF-"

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
      await page.getByRole("tab", { name: "Circuits" }).click()
      await capture("edit-circuits")
      const label = page.getByRole("textbox", { name: "Label" })
      await label.fill("Garden office")
      await label.blur()
      await page.getByRole("status").filter({ hasText: "Saved" }).waitFor()
      await capture("edit-relabelled")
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
      await page.getByRole("tab", { name: "Circuits" }).waitFor()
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
