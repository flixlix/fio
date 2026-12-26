import type { DiffContext } from "./diff-context"
import { emit } from "./diff-context"
import { diffPanels } from "./diff-panels"
import { diffFeeds } from "./diff-switches"
import { diffFloors } from "./diff-rooms"
import type { Op } from "./op-types"
import type { Site } from "./schema"

export class DiffError extends Error {
  public constructor(message: string) {
    super(message)
    this.name = "DiffError"
  }
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => canonical(item))
  if (typeof value !== "object" || value === null) return value
  return Object.fromEntries(
    Object.entries(value)
      .toSorted(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => [key, canonical(item)])
  )
}

function content(site: Site): string {
  const { name, floors, panels, electricianPhone = "" } = site
  return JSON.stringify(canonical({ name, floors, panels, electricianPhone }))
}

export function sameContent(a: Site, b: Site): boolean {
  return content(a) === content(b)
}

export function diffSites(before: Site, after: Site): Op[] {
  if (before.id !== after.id) throw new DiffError("Sites differ in id")
  const context: DiffContext = { work: structuredClone(before), ops: [] }
  if (context.work.name !== after.name) {
    emit(context, { type: "site.rename", name: after.name })
  }
  const phone = after.electricianPhone ?? ""
  if ((context.work.electricianPhone ?? "") !== phone) {
    emit(context, { type: "electrician.set", phone })
  }
  diffFloors(context, after.floors)
  diffPanels(context, after.panels)
  diffFeeds(context, after)
  if (!sameContent(context.work, after)) {
    throw new DiffError("Ops do not reproduce the target site")
  }
  return context.ops
}
