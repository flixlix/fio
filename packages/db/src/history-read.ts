import { describeChanges, groupVersions, parseSite } from "@workspace/core"
import type { SavedVersion, Site, VersionGroup } from "@workspace/core"
import { and, desc, eq, inArray, isNotNull, lt } from "drizzle-orm"
import { users } from "./auth-schema"
import type { Database } from "./client"
import { siteOps } from "./site-schema"

export const historyKinds = ["start", "change", "restore"] as const

type HistoryPoint = { version: number; createdAt: Date }

export type HistoryEntry = HistoryPoint & {
  kind: (typeof historyKinds)[number]
  actor: { id: string; name: string } | null
  changes: string[]
  restored: HistoryPoint | null
}

export type HistoryPage = { entries: HistoryEntry[]; next: number | null }

const versionsPerPage = 500
const entriesPerPage = 20

type NamedVersion = SavedVersion & { actorName: string | null }

async function savedVersions(
  db: Database,
  siteId: string,
  before: number | null
): Promise<NamedVersion[]> {
  const rows = await db
    .select({
      version: siteOps.version,
      actorId: siteOps.actorId,
      actorName: users.name,
      createdAt: siteOps.createdAt,
      restoredFrom: siteOps.restoredFrom,
    })
    .from(siteOps)
    .leftJoin(users, eq(users.id, siteOps.actorId))
    .where(
      and(
        eq(siteOps.siteId, siteId),
        isNotNull(siteOps.doc),
        ...(before === null ? [] : [lt(siteOps.version, before)])
      )
    )
    .orderBy(desc(siteOps.version))
    .limit(versionsPerPage + 1)
  return rows
}

type Saved = { site: Site; createdAt: Date }

export async function savedSites(
  db: Database,
  siteId: string,
  versions: number[]
): Promise<Map<number, Saved>> {
  if (versions.length === 0) return new Map()
  const rows = await db
    .select({
      version: siteOps.version,
      doc: siteOps.doc,
      createdAt: siteOps.createdAt,
    })
    .from(siteOps)
    .where(
      and(
        eq(siteOps.siteId, siteId),
        isNotNull(siteOps.doc),
        inArray(siteOps.version, versions)
      )
    )
  return new Map(
    rows.map((row) => [
      row.version,
      { site: parseSite(row.doc), createdAt: row.createdAt },
    ])
  )
}

function restoredPoint(
  { last }: VersionGroup,
  saved: ReadonlyMap<number, Saved>
): HistoryPoint | null {
  const version = last.restoredFrom
  if (version === null) return null
  const from = saved.get(version)
  return from ? { version, createdAt: from.createdAt } : null
}

type Step = { group: VersionGroup; older: number | null }

type Names = ReadonlyMap<string, string>

function actorOf({ last }: VersionGroup, names: Names) {
  const { actorId } = last
  if (actorId === null) return null
  return { id: actorId, name: names.get(actorId) ?? "" }
}

function toEntry(
  { group, older }: Step,
  saved: ReadonlyMap<number, Saved>,
  names: Names
): HistoryEntry[] {
  const { version, createdAt } = group.last
  const after = saved.get(version)
  if (!after) return []
  const actor = actorOf(group, names)
  const point = { version, createdAt, actor }
  const before = older === null ? null : saved.get(older)
  if (!before) return [{ ...point, kind: "start", changes: [], restored: null }]
  const restored = restoredPoint(group, saved)
  const changes = describeChanges(before.site, after.site)
  if (restored) return [{ ...point, kind: "restore", changes, restored }]
  return changes.length === 0
    ? []
    : [{ ...point, kind: "change", changes, restored }]
}

function toSteps(rows: readonly NamedVersion[]): Step[] {
  const beyond = rows[versionsPerPage]?.version ?? null
  const start = beyond === null ? rows.at(-1) : null
  const edits = start ? rows.slice(0, -1) : rows.slice(0, versionsPerPage)
  const groups = groupVersions(edits)
  if (start) groups.push({ first: start, last: start })
  return groups.map((group, i) => ({
    group,
    older: groups[i + 1]?.last.version ?? beyond,
  }))
}

export async function siteHistory(
  db: Database,
  siteId: string,
  before: number | null
): Promise<HistoryPage> {
  const rows = await savedVersions(db, siteId, before)
  const steps = toSteps(rows).slice(0, entriesPerPage)
  const wanted = steps.flatMap(({ group, older }) => [
    group.last.version,
    ...(older === null ? [] : [older]),
    ...(group.last.restoredFrom === null ? [] : [group.last.restoredFrom]),
  ])
  const saved = await savedSites(db, siteId, [...new Set(wanted)])
  const names = new Map(
    rows.map((row) => [row.actorId ?? "", row.actorName ?? ""])
  )
  const last = steps.at(-1)
  return {
    entries: steps.flatMap((step) => toEntry(step, saved, names)),
    next: last && last.older !== null ? last.group.first.version : null,
  }
}
