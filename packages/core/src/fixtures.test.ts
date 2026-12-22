import { describe, expect, it } from "vite-plus/test"
import { z } from "zod"
import cases from "./apply-ops-cases.json" with { type: "json" }
import { opsSchema } from "./op-schema"
import { OpError } from "./op-types"
import type { Op } from "./op-types"
import { applyOps } from "./ops"
import { siteSchema } from "./schema"
import type { Site } from "./schema"

const casesSchema = z.object({
  base: siteSchema,
  cases: z.array(z.object({ name: z.string(), ops: opsSchema })),
})

const input = casesSchema.parse(cases)

type Expected = { site: Site } | { error: string }

function expectedFor(ops: Op[]): Expected {
  try {
    return { site: applyOps(input.base, ops) }
  } catch (error) {
    if (error instanceof OpError) return { error: error.message }
    throw error
  }
}

const generated = {
  base: input.base,
  cases: input.cases.map(({ name, ops }) => ({
    name,
    ops,
    expected: expectedFor(ops),
  })),
}

const resultSites = generated.cases.flatMap((c) =>
  "site" in c.expected ? [c.expected.site] : []
)
const opTypes = new Set(input.cases.flatMap((c) => c.ops.map((o) => o.type)))
const errorCases = generated.cases.filter((c) => "error" in c.expected)

describe("applyOps fixtures", () => {
  it("matches the committed expectations", async () => {
    await expect(`${JSON.stringify(generated, null, 2)}\n`).toMatchFileSnapshot(
      "../fixtures/apply-ops.json"
    )
  })

  it("produces valid sites", () => {
    for (const site of resultSites) {
      expect(siteSchema.parse(site)).toStrictEqual(site)
    }
  })

  it("covers every op type and some errors", () => {
    expect(opTypes.size).toBe(27)
    expect(errorCases.length).toBeGreaterThan(4)
  })

  it("does not mutate the input", () => {
    const before = structuredClone(input.base)
    for (const c of generated.cases) expectedFor(c.ops)
    expect(input.base).toStrictEqual(before)
  })
})
