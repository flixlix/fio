import { readFileSync } from "node:fs"

import type { Page } from "playwright-core"

import type { Flow } from "./types"
import { site } from "./flow-paths"

const pdfMagic = "%PDF-"

async function showSections(page: Page) {
  const sections = page.getByRole("navigation", { name: "Home sections" })
  const menu = page.getByRole("button", { name: "Menu", exact: true })
  await sections.or(menu).first().waitFor()
  if (!(await sections.isVisible())) await menu.click()
  return sections
}

async function openSection(page: Page, name: string) {
  const sections = await showSections(page)
  await sections.getByRole("link", { name }).click()
  await page.getByRole("heading", { level: 1, name }).waitFor()
}

async function openSettings(page: Page) {
  const sections = await showSections(page)
  await sections.getByRole("button", { name: "Settings" }).click()
  await page.getByRole("dialog", { name: "Settings" }).waitFor()
}

export const editorFlows: readonly Flow[] = [
  {
    name: "setup",
    summary:
      "Start a new home: size the panel, mark the main switch and one per row, finish",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit("/setup")
      await capture("setup")
      await page
        .getByRole("textbox", { name: "What do you call this place?" })
        .fill("Probe flat")
      await page.getByRole("button", { name: "Looks about right" }).click()
      await page.getByRole("switch", { name: "Main switch top left" }).click()
      await page.locator("#preset-rcd").click()
      await page.getByRole("button", { name: /^A6(?:,|$)/u }).click()
      await capture("setup-fix")
      await page.getByRole("button", { name: "That's my panel" }).click()
      await page.waitForURL(/\/setup\/site_/u)
      await page.getByRole("heading", { level: 1 }).waitFor()
      await capture("setup-ready")
    },
  },
  {
    name: "one-thing",
    summary: "Map only the water heater, without drawing the panel",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit("/setup/one")
      await page.getByRole("textbox", { name: "Name" }).fill("Water heater")
      await page.getByRole("button", { name: "Appliance", exact: true }).click()
      const rows = page.getByRole("button", { name: "More rows on the panel" })
      await rows.click()
      await rows.click()
      await page.getByRole("button", { name: /^More its row/u }).click()
      await page.getByRole("button", { name: /^More switch/u }).click()
      await capture("one-thing")
      await page.getByRole("button", { name: "Save", exact: true }).click()
      await page.getByText("Middle row, 2nd from the left.").first().waitFor()
      await capture("one-thing-saved")
    },
  },
  {
    name: "edit-breaker",
    summary: "Open the editor, go to Breakers and relabel a breaker",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}`)
      await capture("edit")
      await openSection(page, "Breakers")
      await capture("edit-breakers")
      const label = page.getByRole("textbox", { name: "Label" })
      await label.fill("Garden office")
      await label.blur()
      await page.getByRole("status").filter({ hasText: "Saved" }).waitFor()
      await capture("edit-relabelled")
    },
  },
  {
    name: "edit-feeds",
    summary: "See which switches go off with FI1",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}?tab=rcd`)
      await capture("edit-feeds")
      await page.getByRole("button", { name: /^FI1,/u }).click()
      await capture("edit-feeds-picked")
    },
  },
  {
    name: "edit-rooms",
    summary:
      "Settings: add a room named like one on another floor, and one already on this floor",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}`)
      await openSettings(page)
      await capture("settings")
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
    name: "labels",
    summary:
      "Open the editor's Data tab, measure a row and download the labels PDF",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}?tab=data`)
      await capture("data")
      const width = page.getByRole("textbox", { name: "Width of row 1" })
      if ((await width.count()) > 0) {
        await width.fill("213")
        await width.press("Enter")
        await page.getByRole("status").filter({ hasText: "Saved" }).waitFor()
      }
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
]
