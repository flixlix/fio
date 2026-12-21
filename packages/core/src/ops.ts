import { panelHandlers } from "./ops-panel"
import { thingHandlers } from "./ops-things"
import { siteHandlers } from "./ops-site"
import type { Op, OpHandlers, OpOf, OpType } from "./op-types"
import type { Site } from "./schema"

const handlers: OpHandlers = {
  ...siteHandlers,
  ...panelHandlers,
  ...thingHandlers,
}

function apply<K extends OpType>(site: Site, op: OpOf<K>) {
  const handler: OpHandlers[K] = handlers[op.type]
  handler(site, op)
}

export function applyOpInPlace(site: Site, op: Op): void {
  apply(site, op)
}

export function applyOps(site: Site, ops: readonly Op[]): Site {
  const draft = structuredClone(site)
  for (const op of ops) apply(draft, op)
  return draft
}

export function applyOp(site: Site, op: Op): Site {
  return applyOps(site, [op])
}
