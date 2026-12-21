import type { Flow, FlowContext } from "./types"
import { viewer } from "./flow-paths"
import { inSequence } from "./util"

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
const needsDbPaths = ["/account"]
const sidebarWidth = 1024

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
    name: "switch-side",
    summary: "Switch the sidebar from the electrical panel to the network",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`${viewer}/panel`)
      const trigger = page
        .getByRole("button", { name: /Electrical panel/u })
        .filter({ visible: true })
      if ((page.viewportSize()?.width ?? 0) < sidebarWidth) {
        await page
          .getByRole("button", { name: "Toggle sidebar" })
          .filter({ visible: true })
          .first()
          .click()
      }
      await trigger.click()
      const network = page.getByRole("menuitemradio", {
        name: "Network cabinet",
      })
      await network.waitFor()
      await capture("switch-side-menu")
      await network.click()
      await page.waitForURL(/\/ports/u)
      await capture("switch-side-network")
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
