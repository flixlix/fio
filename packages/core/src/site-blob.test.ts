import { describe, expect, it } from "vite-plus/test"

import { SITE_BLOB_SIZE, siteBlob } from "./site-blob"

describe(siteBlob, () => {
  it("gives the same blob for the same site id", () => {
    expect(siteBlob("site_lindenweg")).toStrictEqual(siteBlob("site_lindenweg"))
  })

  it("gives sites with different ids different blobs", () => {
    const blobs = new Set(
      Array.from({ length: 50 }, (_, i) => siteBlob(`site_${i}`).path)
    )
    expect(blobs.size).toBe(50)
  })

  it("stays inside the avatar box", () => {
    const paths = Array.from(
      { length: 200 },
      (_, i) => siteBlob(`site_${i}`).path
    ).join(" ")
    const numbers = [...paths.matchAll(/-?\d+(?:\.\d+)?/gu)].map(([n]) =>
      Number(n)
    )
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...numbers)).toBeLessThanOrEqual(SITE_BLOB_SIZE)
  })

  it("turns the gradient to a whole degree", () => {
    const { angle } = siteBlob("site_angle")
    expect(Number.isInteger(angle)).toBe(true)
    expect(angle).toBeGreaterThanOrEqual(0)
    expect(angle).toBeLessThan(360)
  })
})
