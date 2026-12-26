import { readFileSync } from "node:fs"

import type { Page } from "playwright-core"

import type { Flow } from "./types"
import { site, viewer } from "./flow-paths"

const pdfMagic = "%PDF-"

async function showSections(page: Page) {
  const sections = page.getByRole("navigation", { name: "Home sections" })
  const menu = page.getByRole("button", { name: "Menu", exact: true })
  await sections.or(menu).first().waitFor()
  if (!(await sections.isVisible())) await menu.click()
  return sections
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
      "Start a new home: name and size the panel, widen the first switch, leave a slot empty, finish",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit("/setup")
      await capture("setup")
      await page
        .getByRole("textbox", { name: "What do you call this place?" })
        .fill("Probe flat")
      await page
        .getByRole("textbox", { name: "Which panel is it?" })
        .fill("Top floor")
      await page
        .getByRole("combobox", { name: "Codes on its switches" })
        .click()
      await page.getByRole("option", { name: /^B1,/u }).click()
      await page.getByRole("button", { name: "Looks about right" }).click()
      await page.getByRole("button", { name: /^B1(?:,|$)/u }).click()
      await page
        .getByRole("group", { name: "Width in slots" })
        .getByRole("button", { name: "3" })
        .click()
      await capture("setup-fix")
      await page.getByRole("button", { name: /^B5(?:,|$)/u }).click()
      await page.getByRole("button", { name: "Leave this slot empty" }).click()
      await capture("setup-empty-slot")
      await page.getByRole("button", { name: "That's my panel" }).click()
      await page.waitForURL(/\/setup\/site_|\/home\/\w+\/setup/u)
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
      const settings = page.getByRole("button", { name: "Panel settings" })
      await settings.click()
      await capture("edit-panel-settings")
      await settings.click()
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
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/s/${site}/panel?view=list`)
      await page.getByText("Cooktop").first().waitFor()
      await capture("panel-list")
    },
  },
  {
    name: "edit-rooms",
    summary:
      "Settings: add a room named like one on another floor, and one already on this floor",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/s/${site}/panel`)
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
    name: "backup",
    summary:
      "Settings: download a backup, restore it, open the delete question",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(viewer)
      await openSettings(page)
      const settings = page.getByRole("dialog", { name: "Settings" })
      const button = settings.getByRole("button", { name: "Download a backup" })
      await button.scrollIntoViewIfNeeded()
      await capture("backup")
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        button.click(),
      ])
      const path = await download.path()
      await settings.getByLabel("Backup file").setInputFiles({
        name: "wrong.json",
        mimeType: "application/json",
        buffer: Buffer.from("not a backup"),
      })
      await settings.getByRole("alert").waitFor()
      await capture("backup-refused")
      await settings.getByLabel("Backup file").setInputFiles({
        name: download.suggestedFilename(),
        mimeType: "application/json",
        buffer: readFileSync(path),
      })
      await page.getByText("Restored Lindenweg 12").first().waitFor()
      await settings.waitFor({ state: "detached" })
      await capture("backup-restored")
      await openSettings(page)
      await settings.getByRole("button", { name: "Delete this home" }).click()
      await page.getByRole("alertdialog").waitFor()
      await capture("delete-home")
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
      const width = page.getByRole("textbox", { name: /row 1/u })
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
