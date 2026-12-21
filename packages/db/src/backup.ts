import { exportSite, parseSite } from "@workspace/core"
import { asc, gt } from "drizzle-orm"
import type { Database } from "./client"
import { sites } from "./site-schema"

export type PutObject = (key: string, body: string) => Promise<void>

export type BackupResult = { prefix: string; sites: number }

const pageSize = 100

async function backupPage(
  db: Database,
  after: string,
  write: (id: string, body: string) => Promise<void>
): Promise<string[]> {
  const rows = await db
    .select({ id: sites.id, doc: sites.doc })
    .from(sites)
    .where(gt(sites.id, after))
    .orderBy(asc(sites.id))
    .limit(pageSize)
  await Promise.all(
    rows.map(async (row) => {
      await write(row.id, exportSite(parseSite(row.doc)))
    })
  )
  return rows.map((row) => row.id)
}

async function backupFrom(
  db: Database,
  after: string,
  write: (id: string, body: string) => Promise<void>
): Promise<number> {
  const ids = await backupPage(db, after, write)
  if (ids.length < pageSize) return ids.length
  const rest = await backupFrom(db, ids.at(-1) ?? after, write)
  return ids.length + rest
}

export async function backupSites(
  db: Database,
  put: PutObject,
  now: Date
): Promise<BackupResult> {
  const prefix = `backups/${now.toISOString().slice(0, "yyyy-mm-dd".length)}`
  const count = await backupFrom(db, "", async (id, body) => {
    await put(`${prefix}/sites/${id}.json`, body)
  })
  await put(
    `${prefix}/manifest.json`,
    JSON.stringify({
      format: "fio.backup",
      createdAt: now.toISOString(),
      sites: count,
    })
  )
  return { prefix, sites: count }
}

export const backupKeepDays = 30

const dayMs = 86_400_000

export function expiredBackupPrefixes(prefixes: string[], now: Date): string[] {
  const cutoff = now.getTime() - backupKeepDays * dayMs
  return prefixes.filter((prefix) => {
    const day = /backups\/(?<day>\d{4}-\d{2}-\d{2})\//u.exec(prefix)?.groups?.[
      "day"
    ]
    return typeof day === "string" && Date.parse(day) < cutoff
  })
}
