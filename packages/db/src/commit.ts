import { sql } from "drizzle-orm"
import { z } from "zod"
import type { Database } from "./client"
import type { OpSource } from "./site-schema"

export type CommitInput = {
  siteId: string
  baseVersion: number
  doc: unknown
  ops: unknown
  actorId: string | null
  source: OpSource
  clientMutationId: string
  restoredFrom?: number
}

const committedSchema = z.array(z.object({ version: z.number().int() }))

const resultSchema = z.union([
  z.object({ rows: z.array(z.unknown()) }).transform((value) => value.rows),
  z.array(z.unknown()),
])

export function rowsOf(result: unknown): unknown[] {
  return resultSchema.parse(result)
}

export async function commitVersion(
  db: Database,
  input: CommitInput
): Promise<boolean> {
  const next = input.baseVersion + 1
  const doc = JSON.stringify(input.doc)
  const result = await db.execute(sql`
    with kept as (
      update site_ops
      set doc = sites.doc
      from sites
      where sites.id = ${input.siteId} and sites.version = ${input.baseVersion}
        and site_ops.site_id = sites.id and site_ops.version = sites.version
        and site_ops.doc is null
    ), updated as (
      update sites
      set doc = ${doc}::jsonb,
          version = ${next},
          updated_at = now()
      where id = ${input.siteId} and version = ${input.baseVersion}
      returning id, version
    )
    insert into site_ops (site_id, version, ops, actor_id, source, client_mutation_id, doc, restored_from)
    select id, version, ${JSON.stringify(input.ops)}::jsonb, ${input.actorId},
      ${input.source}, ${input.clientMutationId}, ${doc}::jsonb,
      ${input.restoredFrom ?? null}::integer
    from updated
    returning version
  `)
  return committedSchema.parse(rowsOf(result)).length === 1
}
