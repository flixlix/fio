import { AxeBuilder } from "@axe-core/playwright"
import type { Page } from "playwright-core"

import type { Findings } from "./types"

const blockingImpacts = new Set(["serious", "critical"])
const shiftKey = "fioLayoutShift"
const errorStatus = 400

export function watchLayoutShift() {
  Reflect.set(globalThis, "fioLayoutShift", 0)
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const recent = "hadRecentInput" in entry && entry.hadRecentInput === true
      const value =
        "value" in entry && typeof entry.value === "number" ? entry.value : 0
      const total: unknown = Reflect.get(globalThis, "fioLayoutShift")
      if (!recent) {
        Reflect.set(globalThis, "fioLayoutShift", Number(total) + value)
      }
    }
  })
  observer.observe({ type: "layout-shift", buffered: true })
}

function takeShift(key: string) {
  const value: unknown = Reflect.get(globalThis, key)
  Reflect.set(globalThis, key, 0)
  return typeof value === "number" ? value : 0
}

function overflowing() {
  const width = globalThis.innerWidth
  const offenders = [...globalThis.document.querySelectorAll("body *")]
    .filter((el) => el.getBoundingClientRect().right > width + 1)
    .slice(0, 3)
    .map(
      (el) =>
        `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join(".")}`
    )
  const scroll = globalThis.document.documentElement.scrollWidth
  return scroll > width ? offenders : []
}

function sameOriginLinks() {
  return [...globalThis.document.querySelectorAll("a[href]")]
    .filter((a) => a instanceof HTMLAnchorElement)
    .map((a) => a.href)
    .filter((href) => href.startsWith(globalThis.location.origin))
}

async function a11yViolations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze()
  return result.violations
    .filter((v) => blockingImpacts.has(v.impact ?? ""))
    .map((v) => `${v.id} (${String(v.nodes.length)})`)
}

async function brokenLinks(page: Page, checked: Map<string, number>) {
  const links = [...new Set(await page.evaluate(sameOriginLinks))]
  await Promise.all(
    links
      .filter((href) => !checked.has(href))
      .map(async (href) => {
        const response = await page.request.get(href).catch(() => null)
        checked.set(href, response?.status() ?? 0)
      })
  )
  return links.filter((href) => {
    const status = checked.get(href) ?? 0
    return status === 0 || status >= errorStatus
  })
}

export type Probe = { collect: (page: Page) => Promise<Findings> }

export function attachProbe(
  page: Page,
  checkedLinks: Map<string, number>
): Probe {
  const pending = { console: [] as string[], requests: [] as string[] }
  page.on("console", (message) => {
    if (message.type() === "error") pending.console.push(message.text())
  })
  page.on("pageerror", (error) => {
    pending.console.push(error.message)
  })
  page.on("requestfailed", (request) => {
    pending.requests.push(
      `${request.method()} ${request.url()} ${request.failure()?.errorText ?? ""}`
    )
  })
  page.on("response", (response) => {
    const status = response.status()
    if (status >= errorStatus) {
      pending.requests.push(`${String(status)} ${response.url()}`)
    }
  })
  return {
    collect: async (target) => {
      const layoutShift = await target.evaluate(takeShift, shiftKey)
      const findings: Findings = {
        console: pending.console.splice(0),
        requests: pending.requests.splice(0),
        overflow: await target.evaluate(overflowing),
        layoutShift: Math.round(layoutShift * 1000) / 1000,
        a11y: await a11yViolations(target),
        links: await brokenLinks(target, checkedLinks),
      }
      return findings
    },
  }
}
