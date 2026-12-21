import { describe, expect, it } from "vite-plus/test"

import { readableChangelog } from "./release-notes.ts"

describe(readableChangelog, () => {
  it("names sections for people and dates the new version only", () => {
    const changelog = [
      "# web",
      "",
      "## 0.2.0",
      "",
      "### Minor Changes",
      "",
      "- Labels print in colour. ([#56](https://github.com/flixlix/fio/pull/56))",
      "",
      "### Patch Changes",
      "",
      "- Share links open on the panel you shared. ([#57](https://github.com/flixlix/fio/pull/57))",
      "",
      "## 0.1.0 · 2026-12-01",
      "",
      "### Major Changes",
      "",
    ].join("\n")
    expect(readableChangelog(changelog, "2026-12-21")).toBe(
      [
        "# What's new in fio",
        "",
        "## 0.2.0 · 2026-12-21",
        "",
        "### New",
        "",
        "- Labels print in colour. ([#56](https://github.com/flixlix/fio/pull/56))",
        "",
        "### Fixes and polish",
        "",
        "- Share links open on the panel you shared. ([#57](https://github.com/flixlix/fio/pull/57))",
        "",
        "## 0.1.0 · 2026-12-01",
        "",
        "### Breaking changes",
        "",
      ].join("\n")
    )
  })
})
