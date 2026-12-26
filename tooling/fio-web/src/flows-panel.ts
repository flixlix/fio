import { site } from "./flow-paths"
import type { Flow } from "./types"

export const panelFlows: readonly Flow[] = [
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
      const name = page.getByRole("textbox", { name: /^(?:Name|Label)$/u })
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
    name: "edit-labels",
    summary:
      "Edit all labels at once: type one, capitalize, save; then one from its details",
    variants: "all",
    run: async ({ page, visit, capture }) => {
      await visit(`/s/${site}/panel`)
      await page.getByRole("button", { name: "Edit labels" }).click()
      const dialog = page.getByRole("dialog", { name: "Edit labels" })
      await dialog.waitFor()
      await capture("edit-labels")
      await dialog
        .getByRole("textbox", { name: "Label of F11" })
        .fill("garden office")
      await dialog.getByRole("button", { name: "Capitalize" }).click()
      await capture("edit-labels-capitalized")
      await dialog.getByRole("button", { name: "Save labels" }).click()
      await dialog.waitFor({ state: "detached" })
      await page.getByText("Labels saved").waitFor()
      await visit(`/s/${site}/panel?item=F10`)
      await page.getByRole("button", { name: "Edit the label of F10" }).click()
      await capture("edit-label")
      await page.keyboard.press("Enter")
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
]
