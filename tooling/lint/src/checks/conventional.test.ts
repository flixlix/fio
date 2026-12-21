import { describe, expect, it } from "vite-plus/test"

import { conventionalError, headerOf } from "./conventional.ts"

describe(conventionalError, () => {
  it.each([
    "feat: add breaker search",
    "fix(editor): keep the panel open after undo",
    "ci!: drop Node 24",
    "chore(deps): bump vite-plus",
    "feat(apps/web): download labels",
  ])("accepts %s", (message) => {
    expect(conventionalError(message)).toBeNull()
  })

  it.each([
    ["Add breaker search", "is not"],
    ["feature: add breaker search", "is not one of"],
    ["feat:add breaker search", "is not"],
    ["feat: ", "is not"],
    ["Feat: add breaker search", "is not"],
    ["", "is empty"],
    [`fix: ${"x".repeat(100)}`, "characters"],
  ])("rejects %j", (message, reason) => {
    expect(conventionalError(message)).toContain(reason)
  })

  it("reads the first line that is not a git comment", () => {
    expect(headerOf("# Please enter\n\nfix: a\n\nbody")).toBe("fix: a")
  })
})
