import { describe, expect, it } from "vite-plus/test"

import { mapChanges } from "./changed"
import { flows } from "./flows"

describe("changed files to flows", () => {
  it("maps viewer routes to viewer flows", () => {
    expect(
      mapChanges(["apps/web/src/routes/s.$siteId.panel.tsx"]).flows
    ).toStrictEqual(["viewer", "find-breaker", "crawl"])
  })

  it("maps editor and setup files to their flows", () => {
    const map = mapChanges([
      "apps/web/src/components/editor/circuit-form.tsx",
      "apps/web/src/routes/setup/index.tsx",
    ])
    expect(map.flows).toStrictEqual(["setup", "edit-breaker", "labels"])
    expect(map.reasons["setup"]).toStrictEqual([
      "apps/web/src/routes/setup/index.tsx",
    ])
  })

  it("maps the print package to the labels flow", () => {
    expect(mapChanges(["packages/print/src/layout.ts"]).flows).toStrictEqual([
      "labels",
    ])
  })

  it("runs everything for shared UI and core", () => {
    expect(
      mapChanges(["packages/ui/src/components/button.tsx"]).flows
    ).toHaveLength(flows.length)
    expect(mapChanges(["packages/core/src/ops.ts"]).flows).toHaveLength(
      flows.length
    )
  })

  it("runs nothing for tooling and docs", () => {
    expect(
      mapChanges(["tooling/cli/src/main.ts", "docs/adr/0001.md"]).flows
    ).toStrictEqual([])
  })
})
