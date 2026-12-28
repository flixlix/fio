import { readFileSync } from "node:fs"

import type { Locator, Page } from "playwright-core"

import type { Flow, FlowContext } from "./types"
import { site, viewer } from "./flow-paths"

const pdfMagic = "%PDF-"
const drawingInset = 50
const downloadName = /^Download (?:PDF|labels)$/u

async function clickDrawing(choice: Locator) {
  const box = choice.locator("xpath=ancestor::div[2]")
  const size = await box.boundingBox()
  if (!size) throw new Error("The print choice has no box")
  const position = { x: size.width - drawingInset, y: size.height / 2 }
  await box.click({ position })
  if (!(await choice.isChecked())) {
    throw new Error("Clicking the drawing didn't turn the choice on")
  }
}

async function pickParts({ page, capture }: FlowContext) {
  const labels = page.getByRole("checkbox", { name: "Labels" })
  const table = page.getByRole("checkbox", { name: "Table" })
  if ((await labels.count()) === 0) return
  await page.getByText("Strips to cut out").click()
  await capture("without-labels")
  await table.click()
  await capture("nothing-picked")
  await clickDrawing(table)
  await clickDrawing(labels)
}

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
    run: async (context) => {
      const { page, visit, capture } = context
      await visit(`/edit/${site}?tab=data`)
      await capture("data")
      await pickParts(context)
      const width = page.getByRole("textbox", { name: /row 1/u })
      if ((await width.count()) > 0) {
        await width.fill("213")
        await width.press("Enter")
        await page.getByRole("status").filter({ hasText: "Saved" }).waitFor()
      }
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: downloadName }).click(),
      ])
      const file = await download.path()
      const header = readFileSync(file).subarray(0, pdfMagic.length)
      if (download.suggestedFilename() !== "Lindenweg 12 labels.pdf") {
        throw new Error(`Unexpected file ${download.suggestedFilename()}`)
      }
      if (header.toString("latin1") !== pdfMagic) {
        throw new Error("The download is not a PDF")
      }
      await page.getByRole("button", { name: downloadName }).waitFor()
      await capture("labels-downloaded")
    },
  },
]
