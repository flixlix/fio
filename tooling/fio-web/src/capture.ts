import { mkdirSync } from "node:fs"
import path from "node:path"

import type { Browser, Page } from "playwright-core"

import { signIn, signedInStorage } from "./account"
import { openContext } from "./browser"
import { attachProbe, watchLayoutShift } from "./probes"
import type {
  Flow,
  FlowFailure,
  Shot,
  SideResult,
  Variant,
  ViewportName,
} from "./types"
import { variantName } from "./types"
import { pool } from "./util"

export type SideOptions = {
  label: string
  url: string
  out: string
  flows: readonly Flow[]
  variants: readonly Variant[]
  storage: Record<string, string>
}

type FlowRun = {
  browser: Browser
  options: SideOptions
  variant: Variant
  flow: Flow
}

const settleMs = 150
const animationTimeoutMs = 5000
const steadyMs = 100
const steadyTimeoutMs = 5000
const concurrency = 3

function finishPending() {
  const pending = globalThis.document
    .getAnimations()
    .filter(
      (a) =>
        a.playState !== "finished" &&
        a.effect?.getTiming().iterations !== Infinity
    )
  for (const animation of pending) animation.finish()
  return pending.length
}

async function finishAnimations(page: Page, deadline: number): Promise<void> {
  const finished = await page.evaluate(finishPending)
  if (finished === 0 || Date.now() > deadline) return
  await page.waitForTimeout(steadyMs)
  await finishAnimations(page, deadline)
}

function floatingLayout() {
  return [...globalThis.document.querySelectorAll("body *")]
    .filter((el) => {
      const style = globalThis.getComputedStyle(el)
      return style.position === "fixed" || el.getAttribute("role") === "dialog"
    })
    .map((el) => {
      const box = el.getBoundingClientRect()
      const style = globalThis.getComputedStyle(el)
      return `${String(box.x)},${String(box.y)},${String(box.width)},${String(box.height)},${style.opacity},${style.transform}`
    })
    .join("|")
}

async function steady(
  page: Page,
  previous: string,
  deadline: number
): Promise<void> {
  await page.waitForTimeout(steadyMs)
  const current = await page.evaluate(floatingLayout)
  if (current === previous || Date.now() > deadline) return
  await steady(page, current, deadline)
}

async function settle(page: Page) {
  await page.waitForLoadState("networkidle")
  await page.evaluate(async () => {
    await globalThis.document.fonts.ready
  })
  await finishAnimations(page, Date.now() + animationTimeoutMs)
  await steady(
    page,
    await page.evaluate(floatingLayout),
    Date.now() + steadyTimeoutMs
  )
  await page.waitForTimeout(settleMs)
}

function shotFile(run: FlowRun, screen: string) {
  const dir = path.join(
    run.options.out,
    run.options.label,
    variantName(run.variant)
  )
  mkdirSync(dir, { recursive: true })
  return path.join(dir, `${run.flow.name}--${screen}.png`)
}

async function runFlow(
  run: FlowRun
): Promise<{ shots: Shot[]; failure: FlowFailure | null }> {
  const context = await openContext(
    run.browser,
    run.variant,
    run.flow.signedIn === true ? signedInStorage : run.options.storage
  )
  await context.addInitScript(watchLayoutShift)
  const page = await context.newPage()
  const probe = attachProbe(page, new Map())
  const shots: Shot[] = []
  const capture = async (screen: string) => {
    await settle(page)
    const findings = await probe.collect(page)
    const file = shotFile(run, screen)
    const modal = await page
      .locator('[role="dialog"]')
      .filter({ visible: true })
      .count()
    await page.screenshot({
      path: file,
      fullPage: modal === 0,
      animations: "disabled",
      caret: "hide",
    })
    const url = new URL(page.url())
    shots.push({
      id: `${variantName(run.variant)}/${run.flow.name}--${screen}`,
      flow: run.flow.name,
      screen,
      variant: run.variant,
      path: `${url.pathname}${url.search}`,
      file,
      findings,
    })
  }
  const visit = async (target: string) => {
    await page.goto(new URL(target, run.options.url).href)
  }
  try {
    if (run.flow.signedIn === true) await signIn(context, run.options.url)
    await run.flow.run({ page, capture, visit })
    return { shots, failure: null }
  } catch (error) {
    const firstLine =
      error instanceof Error
        ? (error.message.split("\n")[0] ?? "")
        : String(error)
    const evidence = shotFile(run, "failed")
    const saved = await page
      .screenshot({ path: evidence })
      .then(() => ` (screenshot: ${evidence})`)
      .catch(() => "")
    const message = `${firstLine} at ${page.url()}${saved}`
    return {
      shots,
      failure: { flow: run.flow.name, variant: run.variant, error: message },
    }
  } finally {
    await context.close()
  }
}

function applies(flow: Flow, variant: Variant) {
  return (
    flow.variants === "all" ||
    (variant.viewport === "phone" && variant.theme === "light")
  )
}

export async function runSide(
  browser: Browser,
  options: SideOptions
): Promise<SideResult> {
  const runs = options.variants.flatMap((variant) =>
    options.flows
      .filter((flow) => applies(flow, variant))
      .map((flow) => ({ browser, options, variant, flow }))
  )
  const results = await pool(runs, concurrency, runFlow)
  return {
    label: options.label,
    url: options.url,
    shots: results.flatMap((r) => r.shots),
    failures: results.flatMap((r) => (r.failure ? [r.failure] : [])),
  }
}

const viewportNames: readonly ViewportName[] = ["phone", "desktop"]

export const allVariants: readonly Variant[] = viewportNames.flatMap(
  (viewport) =>
    (["light", "dark"] as const).map((theme) => ({ viewport, theme }))
)
