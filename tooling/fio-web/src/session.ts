import path from "node:path"

import { createSeedSite } from "@workspace/core"
import { localStorageSnapshot, repoRoot } from "@workspace/fio-cli"
import type { Browser } from "playwright-core"

import { buildApp, prepareBaseline, resolveRef, serveApp, sh } from "./app"
import type { RunningApp } from "./app"
import { fixedTime, launch } from "./browser"
import { runSide } from "./capture"
import { publishEvidence } from "./publish"
import { evidence, writeReport } from "./report"
import type { Range } from "./report"
import type { Flow, SideResult, Variant } from "./types"
import { inSequence } from "./util"
import { judge } from "./verdict"
import type { Verdict } from "./verdict"

export type SessionOptions = {
  flows: readonly Flow[]
  variants: readonly Variant[]
  base: string | null
  url: string | null
  build: boolean
  publish: boolean
  tolerance: number
  out: string
}

export type SessionResult = { verdict: Verdict; markdown: string; out: string }

export const root = repoRoot

async function storage() {
  const site = { ...createSeedSite(), updatedAt: fixedTime.toISOString() }
  const entries = await localStorageSnapshot([site])
  return entries
}

async function startHead(options: SessionOptions): Promise<RunningApp> {
  if (options.url !== null) return { url: options.url, stop: null }
  if (options.build) await buildApp(root)
  const app = await serveApp(root, path.join(options.out, "head.log"))
  return app
}

async function startBase(
  options: SessionOptions,
  sha: string
): Promise<RunningApp> {
  const dir = await prepareBaseline(root, sha)
  const app = await serveApp(dir, path.join(options.out, "base.log"))
  return app
}

type Side = { label: string; app: RunningApp }

type Capture = {
  browser: Browser
  options: SessionOptions
  entries: Record<string, string>
}

async function capture(side: Side, { browser, options, entries }: Capture) {
  const result = await runSide(browser, {
    label: side.label,
    url: side.app.url,
    out: options.out,
    flows: options.flows,
    variants: options.variants,
    storage: entries,
  })
  return result
}

async function describeRange(base: string | null): Promise<Range> {
  const branch = await sh(root, "git", ["rev-parse", "--abbrev-ref", "HEAD"])
  const head = `${branch}@${await sh(root, "git", ["rev-parse", "--short=7", "HEAD"])}`
  if (base === null) return { base: null, head }
  const short = await sh(root, "git", [
    "rev-parse",
    "--short=7",
    `${base}^{commit}`,
  ])
  return { base: `${base.replace(/^origin\//u, "")}@${short}`, head }
}

async function sides(browser: Browser, options: SessionOptions, apps: Side[]) {
  const entries = await storage()
  const results: SideResult[] = []
  await inSequence(apps, async (side) => {
    results.push(await capture(side, { browser, options, entries }))
  })
  return results
}

export async function runSession(
  options: SessionOptions
): Promise<SessionResult> {
  const sha =
    options.base === null ? null : await resolveRef(root, options.base)
  const apps: Side[] = []
  const browser = await launch()
  try {
    if (sha !== null) {
      apps.push({ label: "before", app: await startBase(options, sha) })
    }
    apps.push({ label: "after", app: await startHead(options) })
    const results = await sides(browser, options, apps)
    const after = results.at(-1)
    if (!after) throw new Error("No result for the working tree")
    const verdict = judge(
      after,
      results.length > 1 ? (results[0] ?? null) : null,
      {
        diffDir: path.join(options.out, "diff"),
        tolerance: options.tolerance,
      }
    )
    const range = await describeRange(options.base)
    const local = writeReport(verdict, range, options.out)
    const markdown = options.publish
      ? await published(verdict, range, options)
      : local
    return { verdict, markdown, out: options.out }
  } finally {
    for (const side of apps) side.app.stop?.()
    await browser.close()
  }
}

async function published(
  verdict: Verdict,
  range: Range,
  options: SessionOptions
) {
  const branch = await sh(root, "git", ["rev-parse", "--abbrev-ref", "HEAD"])
  const links = await publishEvidence(root, verdict.changed, {
    branch,
    head: range.head,
    scratch: options.out,
  })
  return evidence(verdict, range, (file) => links.get(file) ?? file)
}
