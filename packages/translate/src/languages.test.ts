import { describe, expect, it } from "vite-plus/test"
import { preferredLanguages } from "./languages"

describe(preferredLanguages, () => {
  it("offers the languages the browser asks for, once each", () => {
    expect(
      preferredLanguages(["en-GB", "pt-PT", "en-US", "ja-JP", "no"])
    ).toStrictEqual(["en", "pt", "nb"])
  })
})
