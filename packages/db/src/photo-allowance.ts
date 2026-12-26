import { and, eq, lt, sql, sum } from "drizzle-orm"
import type { Database } from "./client"
import { photoReadings } from "./site-schema"

export type PhotoAllowance = { perUser: number; everyone: number }

export type PhotoUse = { userId: string; month: string }

export function monthOf(now: Date): string {
  return now.toISOString().slice(0, "YYYY-MM".length)
}

export async function takePhotoReading(
  db: Database,
  use: PhotoUse,
  allowance: PhotoAllowance
): Promise<boolean> {
  const [used] = await db
    .select({ total: sum(photoReadings.count).mapWith(Number) })
    .from(photoReadings)
    .where(eq(photoReadings.month, use.month))
  if ((used?.total ?? 0) >= allowance.everyone) return false
  const taken = await db
    .insert(photoReadings)
    .values({ ...use, count: 1 })
    .onConflictDoUpdate({
      target: [photoReadings.userId, photoReadings.month],
      set: { count: sql`${photoReadings.count} + 1` },
      setWhere: lt(photoReadings.count, allowance.perUser),
    })
    .returning({ count: photoReadings.count })
  return taken.length > 0
}

export async function returnPhotoReading(
  db: Database,
  use: PhotoUse
): Promise<void> {
  await db
    .update(photoReadings)
    .set({ count: sql`${photoReadings.count} - 1` })
    .where(
      and(
        eq(photoReadings.userId, use.userId),
        eq(photoReadings.month, use.month)
      )
    )
}
