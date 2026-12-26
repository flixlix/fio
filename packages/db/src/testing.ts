import { PGlite, types } from "@electric-sql/pglite"
import { neonConfig } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { z } from "zod"
import { openDatabase } from "./client"
import type { Database } from "./client"

export const migrationsFolder = new URL("../migrations", import.meta.url)
  .pathname

const requestSchema = z.object({
  query: z.string(),
  params: z.array(z.unknown()),
})

const asText = Object.fromEntries(
  Object.keys(types.parsers).map((type) => [type, String])
)

const databases = new Map<string, PGlite>()

async function answerLikeNeon(url: string | URL, init: { body: string }) {
  const client = databases.get(new URL(url).hostname)
  if (!client) throw new Error(`No test database at ${String(url)}`)
  const { query, params } = requestSchema.parse(JSON.parse(init.body))
  try {
    const result = await client.query(query, params, {
      rowMode: "array",
      parsers: asText,
      serializers: asText,
    })
    return Response.json({
      command: "",
      rowCount: result.affectedRows ?? result.rows.length,
      fields: result.fields,
      rows: result.rows,
    })
  } catch (error) {
    if (!(error instanceof Error)) throw error
    const details = Object.fromEntries(Object.entries(error))
    return Response.json(
      { ...details, message: error.message },
      { status: 400 }
    )
  }
}

export async function createTestDatabase(): Promise<Database> {
  const client = new PGlite()
  await migrate(drizzle(client), { migrationsFolder })
  const project = crypto.randomUUID()
  databases.set(`${project}.neon.tech`, client)
  neonConfig.fetchEndpoint = (host) => `https://${host}/sql`
  neonConfig.fetchFunction = answerLikeNeon
  return openDatabase(`postgres://fio:test@${project}.neon.tech/fio`).db
}
