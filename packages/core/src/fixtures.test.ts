import { readFileSync, writeFileSync } from "node:fs"
import { z } from "zod"
import { describe, expect, it } from "vite-plus/test"
import { applyOpsCases, fixtureSite } from "./fixtures"
import { applyOps, OpError, type Op } from "./ops"
import { siteSchema, type Site } from "./schema"

interface FixtureFile {
  base: Site
  cases: {
    name: string
    ops: Op[]
    expected: { site: Site } | { error: string }
  }[]
}

const fixtureFileSchema = z.object({
  base: siteSchema,
  cases: z.array(
    z.object({
      name: z.string(),
      ops: z.array(z.object({ type: z.string() }).loose()),
      expected: z.union([
        z.object({ site: siteSchema }),
        z.object({ error: z.string() }),
      ]),
    })
  ),
})

const fixturePath = new URL("../fixtures/apply-ops.json", import.meta.url)

function generate(): FixtureFile {
  const base = fixtureSite()
  return {
    base,
    cases: applyOpsCases.map(({ name, ops }) => {
      try {
        return { name, ops, expected: { site: applyOps(base, ops) } }
      } catch (error) {
        if (!(error instanceof OpError)) throw error
        return { name, ops, expected: { error: error.message } }
      }
    }),
  }
}

describe("applyOps fixtures", () => {
  const generated = generate()
  if (process.env.FIO_UPDATE_FIXTURES === "1")
    writeFileSync(fixturePath, `${JSON.stringify(generated, null, 2)}\n`)
  const stored = fixtureFileSchema.parse(
    JSON.parse(readFileSync(fixturePath, "utf8"))
  )

  it("matches the committed JSON", () => {
    expect(stored).toEqual(generated)
  })

  it("has a valid base and valid results", () => {
    expect(siteSchema.parse(stored.base)).toEqual(stored.base)
    for (const c of stored.cases)
      if ("site" in c.expected)
        expect(siteSchema.parse(c.expected.site)).toEqual(c.expected.site)
  })

  it("covers every op type and some errors", () => {
    const types = new Set(stored.cases.flatMap((c) => c.ops.map((o) => o.type)))
    expect(types.size).toBe(26)
    expect(
      stored.cases.filter((c) => "error" in c.expected).length
    ).toBeGreaterThan(4)
  })

  it("does not mutate the input", () => {
    const base = fixtureSite()
    for (const c of applyOpsCases) {
      try {
        applyOps(base, c.ops)
      } catch {
        continue
      }
    }
    expect(base).toEqual(fixtureSite())
  })
})
