import { accountFlows } from "./flows-account"
import { editorFlows } from "./flows-editor"
import { viewerFlows } from "./flows-viewer"
import type { Flow } from "./types"

export const flows: readonly Flow[] = [
  ...viewerFlows,
  ...editorFlows,
  ...accountFlows,
]

export function findFlows(names: readonly string[]) {
  const unknown = names.filter((name) => !flows.some((f) => f.name === name))
  if (unknown.length > 0) {
    throw new Error(
      `Unknown flow(s): ${unknown.join(", ")}. Known: ${flows.map((f) => f.name).join(", ")}`
    )
  }
  return flows.filter((f) => names.includes(f.name))
}
