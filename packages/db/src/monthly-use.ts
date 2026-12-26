import { and, eq, lt, sql, sum } from "drizzle-orm"
import type { Database } from "./client"
import { labelTranslations, photoReadings } from "./site-schema"

const tables = { photos: photoReadings, translations: labelTranslations }

export type Allowance = { perUser: number; everyone: number }

export type MonthlyUse = {
  of: keyof typeof tables
  userId: string
  month: string
}

export function monthOf(now: Date): string {
  return now.toISOString().slice(0, "YYYY-MM".length)
}

export async function takeMonthlyUse(
  db: Database,
  { of, userId, month }: MonthlyUse,
  allowance: Allowance
): Promise<boolean> {
  const table = tables[of]
  const [used] = await db
    .select({ total: sum(table.count).mapWith(Number) })
    .from(table)
    .where(eq(table.month, month))
  if ((used?.total ?? 0) >= allowance.everyone) return false
  const taken = await db
    .insert(table)
    .values({ userId, month, count: 1 })
    .onConflictDoUpdate({
      target: [table.userId, table.month],
      set: { count: sql`${table.count} + 1` },
      setWhere: lt(table.count, allowance.perUser),
    })
    .returning({ count: table.count })
  return taken.length > 0
}

export async function returnMonthlyUse(
  db: Database,
  { of, userId, month }: MonthlyUse
): Promise<void> {
  const table = tables[of]
  await db
    .update(table)
    .set({ count: sql`${table.count} - 1` })
    .where(and(eq(table.userId, userId), eq(table.month, month)))
}
