import { readFileSync } from "node:fs"

import type { Page } from "playwright-core"

import type { Flow } from "./types"
import { site } from "./flow-paths"

const pdfMagic = "%PDF-"

async function openSection(page: Page, name: string) {
  const sections = page.getByRole("navigation", { name: "Home sections" })
  if (!(await sections.isVisible())) {
    await page
      .getByRole("button", { name: /^(?:Toggle sidebar|Menu)$/u })
      .click()
  }
  await sections.getByRole("link", { name }).click()
  await page.getByRole("heading", { level: 1, name }).waitFor()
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
      await page.getByRole("button", { name: /^A6,/u }).click()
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
    name: "edit-panel",
    summary: "Edit the panel: rename F11, pick what FI1 feeds",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/s/${site}/panel`)
      await page.getByRole("button", { name: "Edit panel" }).click()
      await page.getByRole("button", { name: "Add another panel" }).waitFor()
      await capture("edit-panel")
      await page.getByRole("button", { name: /^F11,/u }).click()
      const name = page.getByRole("textbox", { name: "Name", exact: true })
      await name.fill("Garden office")
      await name.blur()
      await capture("edit-panel-renamed")
      await page.goto(`${new URL(page.url()).origin}/s/${site}/panel?edit=true`)
      await page.getByRole("button", { name: /^FI1,/u }).click()
      await page.getByRole("button", { name: "+ Add", exact: true }).click()
      await capture("edit-panel-feeds")
    },
  },
  {
    name: "panel-list",
    summary: "Read the panel as a list of what goes off with what",
    variants: "desktop",
    run: async ({ page, visit, capture }) => {
      await visit(`/s/${site}/panel`)
      await page.getByRole("button", { name: "List", exact: true }).click()
      await page.getByText("Goes off with FI1").waitFor()
      await capture("panel-list")
    },
  },
  {
    name: "edit-rooms",
    summary:
      "Add a room named like one on another floor, and one already on this floor",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/edit/${site}?tab=rooms`)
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
]
