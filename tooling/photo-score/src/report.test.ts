import { describe, expect, it } from "vite-plus/test"

import { report } from "./report"

describe("the report for one model", () => {
  it("adds up the scores and averages cost and time over every reading", () => {
    const score = new Map([["labels", { right: 3, of: 4 }]])
    const readings = [
      { line: "hall 1", score, cents: 1, seconds: 10 },
      { line: "hall 2", score, cents: 2, seconds: 20 },
      { line: "hall 3", score: null, cents: 0, seconds: 30 },
    ]
    expect(report("claude-haiku-5-5", readings).split("\n")).toStrictEqual([
      "# claude-haiku-5-5",
      "hall 1",
      "hall 2",
      "hall 3",
      "2 of 3 readings came back",
      "labels: 6 of 8",
      "cost per reading: 1.00 cents",
      "time per reading: 20 seconds",
    ])
  })

  it("says so when the folder holds no panels", () => {
    expect(report("claude-haiku-5-5", [])).toBe("claude-haiku-5-5: no panels")
  })
})
