import { sql } from "drizzle-orm"
import { withDatabase } from "./database"
import { emailReady } from "./email"
import type { WorkerEnv } from "./env"

export async function healthResponse(env: WorkerEnv): Promise<Response> {
  const email = emailReady(env) ? "ready" : "missing"
  try {
    await withDatabase(env, async (db) => {
      await db.execute(sql`select 1`)
    })
    return Response.json({ ok: true, database: "up", email })
  } catch {
    return Response.json(
      { ok: false, database: "down", email },
      { status: 503 }
    )
  }
}
