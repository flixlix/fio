import { neon } from "@neondatabase/serverless"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http"
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as authSchema from "./auth-schema"
import * as siteSchema from "./site-schema"

export const schema = { ...authSchema, ...siteSchema }

export type DatabaseSchema = typeof schema

export type Database = PgDatabase<PgQueryResultHKT, DatabaseSchema>

export type DatabaseHandle = {
  db: Database
  close: () => Promise<void>
}

const neonHost = /\.neon\.tech(?::\d+)?\//u

const nothingToClose = Promise.resolve()

export function isNeonUrl(url: string): boolean {
  return neonHost.test(url)
}

export function openDatabase(url: string): DatabaseHandle {
  if (isNeonUrl(url)) {
    return {
      db: drizzleNeon(neon(url), { schema }),
      close: async () => {
        await nothingToClose
      },
    }
  }
  const client = postgres(url, { max: 1, prepare: false })
  return {
    db: drizzlePostgres(client, { schema }),
    close: async () => {
      await client.end()
    },
  }
}
