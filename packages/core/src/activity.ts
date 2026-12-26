export type SavedVersion = {
  version: number
  actorId: string | null
  createdAt: Date
  restoredFrom: number | null
}

export type VersionGroup = {
  first: SavedVersion
  last: SavedVersion
}

const sessionGapMs = 600_000

function sameSession(newer: SavedVersion, older: SavedVersion): boolean {
  return (
    newer.actorId === older.actorId &&
    newer.restoredFrom === null &&
    older.restoredFrom === null &&
    newer.createdAt.getTime() - older.createdAt.getTime() <= sessionGapMs
  )
}

export function groupVersions(
  newestFirst: readonly SavedVersion[]
): VersionGroup[] {
  const groups: VersionGroup[] = []
  for (const saved of newestFirst) {
    const open = groups.at(-1)
    if (open && sameSession(open.first, saved)) open.first = saved
    else groups.push({ first: saved, last: saved })
  }
  return groups
}
