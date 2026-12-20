import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import { schema } from "./client"
import type { Database } from "./client"

export const migrationsFolder = new URL("../migrations", import.meta.url)
  .pathname

export async function createTestDatabase(): Promise<Database> {
  const db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder })
  return db
}
