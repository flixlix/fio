import { backupSites } from "@workspace/db"
import { withDatabase } from "./database"
import type { WorkerEnv } from "./env"

export async function nightlyBackup(env: WorkerEnv): Promise<void> {
  await withDatabase(env, async (db) => {
    await backupSites(
      db,
      async (key, body) => {
        await env.BACKUPS.put(key, body, {
          httpMetadata: { contentType: "application/json" },
        })
      },
      new Date()
    )
  })
}
