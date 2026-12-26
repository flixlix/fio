import { accountFlows } from "./flows-account"
import { historyFlows } from "./flows-history"
import { editorFlows } from "./flows-editor"
import { siteFlows } from "./flows-sites"
import { viewerFlows } from "./flows-viewer"
import type { Flow } from "./types"

const order = [
  "home",
  "manage-sites",
  "viewer",
  "example-home",
  "find-breaker",
  "add-on-switch",
  "power-out",
  "setup",
  "one-thing",
  "panel-list",
  "edit-panel",
  "edit-rooms",
  "sign-in",
  "synced",
  "labels",
  "share-link",
  "history",
  "label-link",
  "legal",
  "crawl",
]

const rank = (flow: Flow) => order.indexOf(flow.name)

export const flows: readonly Flow[] = [
  ...viewerFlows,
  ...editorFlows,
  ...accountFlows,
  ...historyFlows,
  ...siteFlows,
].toSorted((a, b) => rank(a) - rank(b))

export function findFlows(names: readonly string[]) {
  const unknown = names.filter((name) => !flows.some((f) => f.name === name))
  if (unknown.length > 0) {
    throw new Error(
      `Unknown flow(s): ${unknown.join(", ")}. Known: ${flows.map((f) => f.name).join(", ")}`
    )
  }
  return flows.filter((f) => names.includes(f.name))
}
