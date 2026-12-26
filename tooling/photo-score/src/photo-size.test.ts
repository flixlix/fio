import { describe, expect, it } from "vite-plus/test"
import { fitsClaude, fittedSize } from "./photo-size"

describe("the photo size Claude reads without shrinking it", () => {
  it.each([
    [4032, 3024],
    [3024, 4032],
    [6000, 1000],
  ])("fits %i by %i as large as it can", (width, height) => {
    const size = fittedSize({ width, height })
    expect(fitsClaude(size)).toBe(true)
    expect(Math.abs(size.width / size.height - width / height)).toBeLessThan(
      0.01
    )
    expect(
      fitsClaude({ width: size.width + 28, height: size.height + 28 })
    ).toBe(false)
  })

  it("leaves a small photo alone", () => {
    expect(fittedSize({ width: 1000, height: 800 })).toStrictEqual({
      width: 1000,
      height: 800,
    })
  })
})
