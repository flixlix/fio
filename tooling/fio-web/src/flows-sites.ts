import type { Page } from "playwright-core"

import type { Flow } from "./types"

const seedName = "Lindenweg 12"
const newName = "Holiday flat"

async function openMenu(page: Page, name: string) {
  await page.getByRole("button", { name: `Manage ${name}` }).click()
  await page.getByRole("menu").waitFor()
}

async function rightClickRow(page: Page, name: string) {
  await page
    .getByRole("link", { name: new RegExp(name, "u") })
    .first()
    .click({ button: "right" })
  await page.getByRole("menuitem", { name: "Open site" }).waitFor()
}

export const siteFlows: readonly Flow[] = [
  {
    name: "manage-sites",
    summary: "Rename a site from the home list, then delete it",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit("/")
      await rightClickRow(page, seedName)
      await capture("site-context-menu")
      await page.keyboard.press("Escape")
      await page.getByRole("menu").waitFor({ state: "hidden" })
      await openMenu(page, seedName)
      await capture("site-menu")
      await page.getByRole("menuitem", { name: "Rename" }).click()
      await page
        .getByRole("textbox", { name: "Name", exact: true })
        .fill(newName)
      await page.getByRole("button", { name: "Save" }).click()
      await page.getByRole("link", { name: new RegExp(newName, "u") }).waitFor()
      await capture("site-renamed")
      await openMenu(page, newName)
      await page.getByRole("menuitem", { name: "Delete site" }).click()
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
