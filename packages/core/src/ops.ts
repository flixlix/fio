import { panelHandlers } from "./ops-panel"
import { thingHandlers } from "./ops-things"
import { siteHandlers } from "./ops-site"
import { OpError } from "./op-types"
import type { Op, OpHandlers, OpOf, OpType } from "./op-types"
import type { Site } from "./schema"

const handlers: OpHandlers = {
  ...siteHandlers,
  ...panelHandlers,
  ...thingHandlers,
}

export function applyOpInPlace<K extends OpType>(
  site: Site,
  op: OpOf<K>
): void {
  const handler: OpHandlers[K] = handlers[op.type]
  handler(site, op)
}

export function applyOps(site: Site, ops: readonly Op[]): Site {
  const draft = structuredClone(site)
  for (const op of structuredClone(ops)) applyOpInPlace(draft, op)
  return draft
}

export function applyOpsOrReason(
  site: Site,
  ops: readonly Op[]
): Site | string {
  try {
    return applyOps(site, ops)
  } catch (error) {
    if (error instanceof OpError) return error.message
    throw error
  }
}
