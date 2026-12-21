import path from "node:path"

import { createSeedSite } from "@workspace/core"
import { localStorageSnapshot, repoRoot } from "@workspace/fio-cli"
import type { Browser } from "playwright-core"

import { buildApp, prepareBaseline, resolveRef, serveApp, sh } from "./app"
import type { RunningApp } from "./app"
import { prepareAccount } from "./account"
import { fixedTime, launch } from "./browser"
import { runSide } from "./capture"
import { appEnv, startDatabase } from "./database"
import type { LocalDatabase } from "./database"
import { publishEvidence } from "./publish"
import { evidence, mainScreens, writeReport } from "./report"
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
  db: boolean
  publish: boolean
  tolerance: number
  out: string
}

export type SessionResult = { verdict: Verdict; markdown: string; out: string }

export const root = repoRoot

function seedSite() {
  return { ...createSeedSite(), updatedAt: fixedTime.toISOString() }
}

async function storage() {
  const entries = await localStorageSnapshot([seedSite()])
  return entries
}

async function withAccount(app: RunningApp, database: LocalDatabase) {
  try {
    await prepareAccount(app.url, [seedSite()])
  } catch (error) {
    app.stop?.()
    database.stop()
    throw error
  }
  return {
    url: app.url,
    stop: () => {
      app.stop?.()
      database.stop()
    },
  }
}

async function launchApp(
  dir: string,
  label: string,
  options: SessionOptions
): Promise<RunningApp> {
  const log = path.join(options.out, `${label}.log`)
  const database = options.db
    ? await startDatabase(
        dir,
        path.join(options.out, `${label}-pg`),
        path.join(options.out, `${label}-db.log`)
      )
    : null
  if (database === null) {
    const app = await serveApp({ root: dir, log })
    return app
  }
  const app = await serveApp({ root: dir, log, env: appEnv(database) })
  const ready = await withAccount(app, database)
  return ready
}

async function startHead(options: SessionOptions): Promise<RunningApp> {
  if (options.url !== null) return { url: options.url, stop: null }
  if (options.build) await buildApp(root)
  const app = await launchApp(root, "head", options)
  return app
}

async function startBase(
  options: SessionOptions,
  sha: string
): Promise<RunningApp> {
  const dir = await prepareBaseline(root, sha)
  const app = await launchApp(dir, "base", options)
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
  const links = await publishEvidence(root, mainScreens(verdict.changed), {
    branch,
    head: range.head,
    scratch: options.out,
  })
  return evidence(verdict, range, (file) => links.get(file) ?? file)
}
