import { mkdirSync } from "node:fs"
import path from "node:path"

import type { Browser, Page } from "playwright-core"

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
const concurrency = 3

const animationLimitMs = 2000

async function settle(page: Page) {
  await page.waitForLoadState("networkidle")
  await page.evaluate(async () => {
    await globalThis.document.fonts.ready
  })
  await page.waitForTimeout(settleMs)
  await page.evaluate(async (limit) => {
    const running = globalThis.document
      .getAnimations()
      .filter((a) => a.playState === "running")
      .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
    const finished = Promise.allSettled(
      running.map(async (a) => {
        await a.finished
      })
    )
    const timeout = Promise.withResolvers<boolean>()
    globalThis.setTimeout(() => {
      timeout.resolve(true)
    }, limit)
    await Promise.race([finished, timeout.promise])
  }, animationLimitMs)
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
    run.options.storage
  )
  await context.addInitScript(watchLayoutShift)
  const page = await context.newPage()
  const probe = attachProbe(page, new Map())
  const shots: Shot[] = []
  const capture = async (screen: string) => {
    await settle(page)
    const findings = await probe.collect(page)
    const file = shotFile(run, screen)
    await page.screenshot({
      path: file,
      fullPage: true,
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
    await run.flow.run({ page, capture, visit })
    return { shots, failure: null }
  } catch (error) {
    const message =
      error instanceof Error
        ? (error.message.split("\n")[0] ?? "")
        : String(error)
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
