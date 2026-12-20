import { sql } from "drizzle-orm"
import { withDatabase } from "./database"
import type { WorkerEnv } from "./env"

export async function healthResponse(env: WorkerEnv): Promise<Response> {
  try {
    await withDatabase(env, async (db) => {
      await db.execute(sql`select 1`)
    })
    return Response.json({ ok: true, database: "up" })
  } catch {
    return Response.json({ ok: false, database: "down" }, { status: 503 })
  }
}
