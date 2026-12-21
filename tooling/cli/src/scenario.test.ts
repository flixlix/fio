import { readFileSync } from "node:fs"

import { siteIssues } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"

import { CliError } from "./errors"
import { loadScenario } from "./scenario"
import { smallFlat } from "./testing"

function failure(text: string) {
  try {
    loadScenario(text)
  } catch (error) {
    if (error instanceof CliError) return error
    throw error
  }
  throw new Error("expected the scenario to fail")
}

describe("scenarios", () => {
  it("builds a valid site with stable ids", () => {
    const text = readFileSync(smallFlat, "utf8")
    const site = loadScenario(text)
    expect(loadScenario(text)).toStrictEqual(site)
    expect(site.id).toBe("site_small_flat")
    expect(siteIssues(site).filter((i) => i.level === "error")).toStrictEqual(
      []
    )
  })

  it("keeps rows, codes and RCD links", () => {
    const [panel] = loadScenario(readFileSync(smallFlat, "utf8")).panels
    expect(panel?.rowCount).toBe(2)
    expect(panel?.switches.map((m) => m.code)).toStrictEqual([
      "Q1",
      "FI1",
      "F1",
      "F2",
      "F3",
      "F4",
      "F5",
      "F6",
    ])
    expect(panel?.switches.find((m) => m.code === "F1")).toMatchObject({
      id: "mod_f1",
      rcdId: "mod_fi1",
    })
  })

  it("accepts JSON and expands code ranges", () => {
    const site = loadScenario(
      JSON.stringify({ name: "Ranges", panels: [{ rows: [["FI1", "F1-F3"]] }] })
    )
    expect(site.panels[0]?.switches.map((m) => [m.code, m.type])).toStrictEqual(
      [
        ["FI1", "rcd"],
        ["F1", "breaker"],
        ["F2", "breaker"],
        ["F3", "breaker"],
      ]
    )
  })

  it("reports unknown rooms, bad RCDs and format errors", () => {
    const broken = failure(
      JSON.stringify({
        name: "Broken",
        floors: [{ name: "Ground", rooms: ["Kitchen"] }],
        panels: [
          {
            rows: [
              [
                {
                  code: "F1",
                  rcd: "FI9",
                  things: [{ name: "Oven", kind: "appliance", room: "Cellar" }],
                },
              ],
            ],
          },
        ],
      })
    )
    expect(broken.code).toBe("invalid")
    expect(broken.details.join("\n")).toContain('unknown room "Cellar"')
    expect(broken.details.join("\n")).toContain('"FI9" is not an RCD')
  })

  it("reports invalid YAML and unknown fields", () => {
    expect(failure("name: [").code).toBe("invalid")
    expect(
      failure("name: X\npanels: [{ rows: [[{ cod: F1 }]] }]").details.length
    ).toBeGreaterThan(0)
  })
})
