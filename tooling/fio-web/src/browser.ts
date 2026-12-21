import { existsSync } from "node:fs"
import { env } from "node:process"

import { chromium } from "playwright-core"
import type { Browser, BrowserContext } from "playwright-core"

import type { Variant } from "./types"
import { scale } from "./crop"
import { viewports } from "./types"

export const fixedTime = new Date("2026-02-01T09:00:00.000Z")
const bundledChromium = "/opt/pw-browsers/chromium"

function chromiumPath() {
  const configured = env["FIO_WEB_CHROMIUM"]
  if (typeof configured === "string" && configured !== "") return configured
  return existsSync(bundledChromium) ? bundledChromium : null
}

export async function launch(): Promise<Browser> {
  const executablePath = chromiumPath()
  const browser = await chromium.launch(
    executablePath === null ? {} : { executablePath }
  )
  return browser
}

function seedStorage(entries: Record<string, string>) {
  if (globalThis.localStorage.getItem("fio:sites") !== null) return
  for (const [key, value] of Object.entries(entries)) {
    globalThis.localStorage.setItem(key, value)
  }
}

const stillCss =
  "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}"

function freezeMotion(css: string) {
  globalThis.document.addEventListener("DOMContentLoaded", () => {
    const style = globalThis.document.createElement("style")
    style.textContent = css
    globalThis.document.head.append(style)
  })
}

function applyTheme(theme: string) {
  globalThis.document.addEventListener("DOMContentLoaded", () => {
    globalThis.document.documentElement.classList.toggle(
      "dark",
      theme === "dark"
    )
  })
}

export async function openContext(
  browser: Browser,
  variant: Variant,
  storage: Record<string, string>
): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport: viewports[variant.viewport],
    deviceScaleFactor: scale,
    colorScheme: variant.theme,
    reducedMotion: "reduce",
    isMobile: variant.viewport === "phone",
    hasTouch: variant.viewport === "phone",
  })
  await context.addInitScript(seedStorage, storage)
  await context.addInitScript(applyTheme, variant.theme)
  await context.addInitScript(freezeMotion, stillCss)
  await context.clock.setFixedTime(fixedTime)
  return context
}
