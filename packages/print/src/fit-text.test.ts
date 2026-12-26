import { describe, expect, it } from "vite-plus/test"
import { fitText } from "./fit-text"
import type { Measure } from "./fit-text"

const measure: Measure = (text, size) => (text.length * size) / 2
const box = { width: 45, height: 21, largest: 8, smallest: 5 }

describe("fitting a label into its cell", () => {
  it("keeps short words at the largest size", () => {
    expect(fitText("Oven", box, measure)).toStrictEqual({
      size: 8,
      lines: ["Oven"],
    })
  })

  it("shrinks before it breaks a word", () => {
    expect(fitText("Doorbell & smoke detectors", box, measure)).toStrictEqual({
      size: 6,
      lines: ["Doorbell &", "smoke detectors"],
    })
  })

  it("breaks a word that is too long at any size", () => {
    const { lines } = fitText("Waschmaschinensteckdose", box, measure)
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.join("")).toBe("Waschmaschinensteckdose")
  })

  it("ends in dots when the words cannot fit", () => {
    const text = "Kitchen sockets, dining room and all of the garden lights"
    const { size, lines } = fitText(text, box, measure)
    expect(size).toBe(5)
    expect(lines).toHaveLength(3)
    expect(lines.at(-1)).toMatch(/…$/u)
    for (const line of lines) {
      expect(measure(line, size)).toBeLessThanOrEqual(box.width)
    }
  })

  it("draws nothing for an empty label", () => {
    expect(fitText("", box, measure).lines).toStrictEqual([])
  })
})
