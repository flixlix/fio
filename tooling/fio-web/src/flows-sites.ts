import type { Page } from "playwright-core"

import type { Flow } from "./types"

const seedName = "Lindenweg 12"
const newName = "Holiday flat"

async function openMenu(page: Page, name: string) {
  await page.getByRole("button", { name: `Manage ${name}` }).click()
  await page.getByRole("menu").waitFor()
}

async function clickRowEdge(page: Page, name: string) {
  const row = page.getByRole("listitem").filter({ hasText: name }).first()
  const box = await row.boundingBox()
  if (!box) throw new Error(`No row for ${name}`)
  await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2)
  await page.waitForURL(/\/(?:s\/site_|home\/)/u)
}

async function renameTo(page: Page, name: string) {
  await page.getByRole("menuitem", { name: "Rename" }).click()
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name)
  await page.getByRole("button", { name: "Save" }).click()
  await page.getByRole("link", { name: new RegExp(name, "u") }).waitFor()
}

async function rightClickRow(page: Page, name: string) {
  await page
    .getByRole("link", { name: new RegExp(name, "u") })
    .first()
    .click({ button: "right" })
  await page.getByRole("menuitem", { name: "Open home" }).waitFor()
}

export const siteFlows: readonly Flow[] = [
  {
    name: "manage-sites",
    summary: "Rename a home from the start page, then delete it",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit("/")
      await clickRowEdge(page, seedName)
      await visit("/")
      await rightClickRow(page, seedName)
      await capture("site-context-menu")
      await page.keyboard.press("Escape")
      await page.getByRole("menu").waitFor({ state: "hidden" })
      await openMenu(page, seedName)
      await capture("site-menu")
      await renameTo(page, newName)
      await capture("site-renamed")
      await openMenu(page, newName)
      await page.getByRole("menuitem", { name: "Delete home" }).click()
      await page.getByRole("alertdialog").waitFor()
      await capture("site-delete-confirm")
      await page.getByRole("button", { name: "Delete", exact: true }).click()
      await page.getByRole("alertdialog").waitFor({ state: "hidden" })
      await page
        .getByRole("link", { name: new RegExp(newName, "u") })
        .waitFor({ state: "detached" })
      await capture("site-deleted")
    },
  },
]
