import { fromHomePath } from "@workspace/core"
import type { Flow, FlowContext } from "./types"
import { example, viewer } from "./flow-paths"
import { inSequence } from "./util"

const viewerScreens: readonly (readonly [string, string, RegExp | null])[] = [
  ["site", viewer, null],
  ["panel", `${viewer}/panel`, null],
  ["breaker-f7", `${viewer}/b/F7`, /voltage tester/u],
  ["room-kitchen", `${viewer}/r/kitchen`, null],
]

const crawlLimit = 60
const needsDbPaths = ["/account"]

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
  await context.capture(
    `crawl${fromHomePath(next).replaceAll(/[^\w]+/gu, "-")}`
  )
  const found = await context.page.evaluate(localPaths)
  const fresh = [...new Set(found)].filter((p) => !seen.has(p))
  for (const p of fresh) seen.add(p)
  await crawl(context, [...rest, ...fresh], seen)
}

export const viewerFlows: readonly Flow[] = [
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
    name: "legal",
    summary: "Privacy policy, legal notice and terms",
    variants: "all",
    run: async ({ visit, capture }) => {
      await visit("/privacy")
      await capture("privacy")
      await visit("/legal")
      await capture("legal")
      await visit("/terms")
      await capture("terms")
    },
  },
  {
    name: "viewer",
    summary: "Viewer pages: site, panel, a breaker, a room",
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
    name: "example-home",
    summary: "The example home that the landing page links to",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(example)
      await capture("example-home")
      await page.getByRole("searchbox").waitFor()
    },
  },
  {
    name: "find-breaker",
    summary: 'Search "dishwasher" on the viewer and open the breaker',
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(viewer)
      await page.getByRole("searchbox").fill("dishwasher")
      const result = page.getByRole("link", { name: /F2/u })
      await result.waitFor()
      await capture("find-dishwasher")
      await result.click()
      await page.waitForURL(/item=F2/u)
      await capture("find-dishwasher-open")
    },
  },
  {
    name: "add-on-switch",
    summary: "Write down one more light on a switch from its answer",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`${viewer}/panel?item=F7`)
      await page.getByRole("button", { name: "Edit", exact: true }).click()
      await capture("switch-edit")
      await page.getByRole("textbox", { name: "What goes dark" }).fill("Lamp")
      await page.getByRole("button", { name: "Light", exact: true }).click()
      await page.getByRole("button", { name: "Add", exact: true }).click()
      await page.getByRole("button", { name: /Lamp/u }).waitFor()
      await capture("switch-edit-added")
    },
  },
  {
    name: "power-out",
    summary: "Save an electrician's number on the power page",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`${viewer}/out`)
      await capture("power-out")
      await page.getByRole("button", { name: /electrician's number/u }).click()
      await page
        .getByRole("textbox", { name: "Phone number" })
        .fill("+49 30 1234567")
      await page.getByRole("button", { name: "Save", exact: true }).click()
      await page.getByRole("link", { name: /^Call/u }).waitFor()
      await capture("power-out-number")
    },
  },
  {
    name: "crawl",
    summary: "Every page reachable by links from / (phone, light)",
    variants: "phone-light",
    run: async (context) => {
      await crawl(context, ["/"], new Set(["/", ...needsDbPaths]))
    },
  },
]
