import { describe, expect, it } from "vite-plus/test"
import { users } from "./auth-schema"
import { monthOf, returnMonthlyUse, takeMonthlyUse } from "./monthly-use"
import type { MonthlyUse } from "./monthly-use"
import { createTestDatabase } from "./testing"

const pgliteTestTimeout = 30_000

const allowance = { perUser: 2, everyone: 3 }
const january = monthOf(new Date("2027-01-31T23:59:00.000Z"))
const february = monthOf(new Date("2027-02-01T00:00:00.000Z"))

async function setup() {
  const db = await createTestDatabase()
  await db.insert(users).values([
    { id: "u_a", name: "A", email: "a@example.com" },
    { id: "u_b", name: "B", email: "b@example.com" },
  ])
  return async (
    userId: string,
    month = january,
    of: MonthlyUse["of"] = "photos"
  ) => {
    const use = { of, userId, month }
    const taken = await takeMonthlyUse(db, use, allowance)
    return {
      taken,
      giveBack: async () => {
        await returnMonthlyUse(db, use)
      },
    }
  }
}

describe("monthly allowance", { timeout: pgliteTestTimeout }, () => {
  it("stops an account at its limit until the next month", async () => {
    const take = await setup()
    const first = await Promise.all([take("u_a"), take("u_a"), take("u_a")])
    expect(first.filter((use) => use.taken)).toHaveLength(2)
    await expect(take("u_a", february)).resolves.toMatchObject({ taken: true })
    await expect(take("u_a", january, "translations")).resolves.toMatchObject({
      taken: true,
    })
  })

  it("stops everyone at the shared limit", async () => {
    const take = await setup()
    await take("u_a")
    await take("u_a")
    await take("u_b")
    await expect(take("u_b")).resolves.toMatchObject({ taken: false })
  })

  it("gives a reading back when it failed", async () => {
    const take = await setup()
    await take("u_a")
    const second = await take("u_a")
    await second.giveBack()
    await expect(take("u_a")).resolves.toMatchObject({ taken: true })
  })
})
