import { createSeedSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { renderLabelsPdf } from "./render"

const url = "https://fio.example/s/QKO91G1KfGaeEazrzcOxHG"
const landscape = "842 595"
const portrait = "595 842"

async function textOf(parts: Parameters<typeof renderLabelsPdf>[1]) {
  const bytes = await renderLabelsPdf(createSeedSite(), parts)
  return new TextDecoder("latin1").decode(bytes)
}

async function pagesOf(parts: Parameters<typeof renderLabelsPdf>[1]) {
  const text = await textOf(parts)
  return [...text.matchAll(/MediaBox \[0 0 (?<w>[\d.]+) (?<h>[\d.]+)\]/gu)].map(
    ({ groups }) =>
      [groups?.["w"], groups?.["h"]]
        .map((size) => Number(size).toFixed(0))
        .join(" ")
  )
}

describe("labels PDF", () => {
  it("asks the printer for its actual size", async () => {
    const text = await textOf({ labels: true, table: true, url })
    expect(text.startsWith("%PDF-1.7")).toBe(true)
    expect(text).toContain("/PrintScaling /None")
    expect(text).not.toContain("DisplayDocTitle")
  })

  it("prints only the parts you pick", async () => {
    const both = await pagesOf({ labels: true, table: true, url })
    expect(new Set(both)).toStrictEqual(new Set([landscape, portrait]))
    const strips = await pagesOf({ labels: true, table: false, url: null })
    expect(new Set(strips)).toStrictEqual(new Set([landscape]))
    const table = await pagesOf({ labels: false, table: true, url: null })
    expect(new Set(table)).toStrictEqual(new Set([portrait]))
    const code = await pagesOf({ labels: false, table: false, url })
    expect(code).toStrictEqual([portrait])
  })
})
