import { applyOpInPlace } from "./ops"
import type { Op } from "./op-types"
import type { Site } from "./schema"

export type DiffContext = {
  work: Site
  ops: Op[]
}

export function emit(context: DiffContext, op: Op): void {
  const copy = structuredClone(op)
  context.ops.push(copy)
  applyOpInPlace(context.work, structuredClone(copy))
}

export function idSet(items: readonly { id: string }[]): Set<string> {
  return new Set(items.map((item) => item.id))
}

export function changed<T extends object, K extends keyof T>(
  from: T,
  to: T,
  keys: readonly K[]
): Partial<Pick<T, K>> {
  const patch: Partial<Pick<T, K>> = {}
  for (const key of keys) {
    if (from[key] !== to[key]) patch[key] = to[key]
  }
  return patch
}

export function isEmpty(patch: object): boolean {
  return Object.keys(patch).length === 0
}
