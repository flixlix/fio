import type { R2Bucket } from "@cloudflare/workers-types/index.ts"
import { backupSites, expiredBackupPrefixes } from "@workspace/db"
import { withDatabase } from "./database"
import type { WorkerEnv } from "./env"

async function deletePrefix(bucket: R2Bucket, prefix: string): Promise<void> {
  const listed = await bucket.list({ prefix })
  if (listed.objects.length === 0) return
  await bucket.delete(listed.objects.map((object) => object.key))
  if (listed.truncated) await deletePrefix(bucket, prefix)
}

async function pruneBackups(bucket: R2Bucket, now: Date): Promise<void> {
  const listed = await bucket.list({ prefix: "backups/", delimiter: "/" })
  await Promise.all(
    expiredBackupPrefixes(listed.delimitedPrefixes, now).map(async (prefix) => {
      await deletePrefix(bucket, prefix)
    })
  )
}

export async function nightlyBackup(env: WorkerEnv): Promise<void> {
  const now = new Date()
  await withDatabase(env, async (db) => {
    await backupSites(
      db,
      async (key, body) => {
        await env.BACKUPS.put(key, body, {
          httpMetadata: { contentType: "application/json" },
        })
      },
      now
    )
  })
  await pruneBackups(env.BACKUPS, now)
}
