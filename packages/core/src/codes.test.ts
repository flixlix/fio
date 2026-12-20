import { describe, expect, it } from "vite-plus/test"
import { expandCodes, expandNumbers, guessModuleType, nextCode } from "./codes"

describe("codes", () => {
  it("expands ranges", () => {
    expect(expandCodes("F1-F4")).toStrictEqual(["F1", "F2", "F3", "F4"])
    expect(expandCodes("F1 – F3")).toStrictEqual(["F1", "F2", "F3"])
    expect(expandCodes("F01-F03")).toStrictEqual(["F01", "F02", "F03"])
  })

  it("expands lists and single codes", () => {
    expect(expandCodes("F1..3, FI1 FI2")).toStrictEqual([
      "F1",
      "F2",
      "F3",
      "FI1",
      "FI2",
    ])
    expect(expandCodes("Q1")).toStrictEqual(["Q1"])
    expect(expandNumbers("1-3, 7")).toStrictEqual([1, 2, 3, 7])
  })

  it("refuses huge ranges", () => {
    expect(() => expandCodes("F1-F500")).toThrow(RangeError)
  })

  it("guesses module types", () => {
    expect(guessModuleType("F12")).toBe("breaker")
    expect(guessModuleType("FI2")).toBe("rcd")
    expect(guessModuleType("Q1")).toBe("main")
    expect(guessModuleType("SPD")).toBe("other")
  })

  it("suggests the next code", () => {
    expect(nextCode(["F1", "F9", "FI1"], "F")).toBe("F10")
    expect(nextCode([], "FI")).toBe("FI1")
  })
})
