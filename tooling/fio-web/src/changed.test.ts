import { describe, expect, it } from "vite-plus/test"

import { mapChanges } from "./changed"
import { flows } from "./flows"

describe("changed files to flows", () => {
  it("maps viewer routes to viewer flows", () => {
    expect(
      mapChanges(["apps/web/src/routes/s.$siteId.r.$roomId.tsx"]).flows
    ).toStrictEqual(["viewer", "find-breaker", "crawl"])
  })

  it("maps editor and setup files to their flows", () => {
    const map = mapChanges([
      "apps/web/src/components/editor/breaker-form.tsx",
      "apps/web/src/routes/setup/index.tsx",
    ])
    expect(map.flows).toStrictEqual([
      "setup",
      "edit-panel",
      "edit-rooms",
      "labels",
    ])
    expect(map.reasons["setup"]).toStrictEqual([
      "apps/web/src/routes/setup/index.tsx",
    ])
  })

  it("maps the print package to the flows that print or show a QR code", () => {
    expect(mapChanges(["packages/print/src/layout.ts"]).flows).toStrictEqual([
      "setup",
      "labels",
    ])
  })

  it("maps share link files to the share-link flow", () => {
    expect(
      mapChanges([
        "apps/web/src/components/editor/share-links-card.tsx",
        "apps/web/src/routes/s.$siteId.tsx",
      ]).flows
    ).toStrictEqual([
      "viewer",
      "example-home",
      "find-breaker",
      "synced",
      "labels",
      "share-link",
      "label-link",
      "crawl",
    ])
  })

  it("maps site menu files to the manage-sites flow", () => {
    expect(
      mapChanges([
        "apps/web/src/components/site-actions-menu.tsx",
        "apps/web/src/components/editor/data-card.tsx",
      ]).flows
    ).toStrictEqual([
      "home",
      "manage-sites",
      "labels",
      "share-link",
      "label-link",
    ])
  })

  it("maps sign-in and account files to the signed-in flows", () => {
    expect(
      mapChanges(["apps/web/src/components/account-bar.tsx"]).flows
    ).toStrictEqual(["home", "sign-in", "synced"])
  })

  it("runs everything for shared UI, core and the backend", () => {
    expect(mapChanges(["packages/api/src/routes-sites.ts"]).flows).toHaveLength(
      flows.length
    )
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
