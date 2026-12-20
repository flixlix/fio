import { openDatabase } from "@workspace/db"
import type { Database } from "@workspace/db"
import type { WorkerEnv } from "./env"

export async function withDatabase<T>(
  env: WorkerEnv,
  run: (db: Database) => Promise<T>
): Promise<T> {
  const handle = openDatabase(env.DATABASE_URL ?? "")
  try {
    return await run(handle.db)
  } finally {
    await handle.close()
  }
}
