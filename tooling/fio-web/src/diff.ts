import { readFileSync, writeFileSync } from "node:fs"

import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"

export type Box = { top: number; bottom: number }

export type DiffResult = {
  changed: boolean
  ratio: number
  pixels: number
  sizeChanged: boolean
  rows: Box | null
}

const channels = 4
const full = 255

function changedRows(diff: PNG): Box | null {
  const rowBytes = diff.width * channels
  const marked = (offset: number) =>
    diff.data[offset] === full &&
    diff.data[offset + 1] === 0 &&
    diff.data[offset + 2] === 0
  const rowChanged = (y: number) => {
    for (let x = 0; x < rowBytes; x += channels) {
      if (marked(y * rowBytes + x)) return true
    }
    return false
  }
  const rows = Array.from({ length: diff.height }, (_, y) => y).filter((y) =>
    rowChanged(y)
  )
  const top = rows.at(0) ?? null
  const bottom = rows.at(-1) ?? null
  return top === null || bottom === null ? null : { top, bottom }
}

function padded(image: PNG, width: number, height: number) {
  if (image.width === width && image.height === height) return image
  const out = new PNG({ width, height })
  out.data.fill(0)
  PNG.bitblt(image, out, 0, 0, image.width, image.height, 0, 0)
  return out
}

export function diffImages(
  before: string,
  after: string,
  options: { out: string; tolerance: number }
): DiffResult {
  const a = PNG.sync.read(readFileSync(before))
  const b = PNG.sync.read(readFileSync(after))
  const width = Math.max(a.width, b.width)
  const height = Math.max(a.height, b.height)
  const diff = new PNG({ width, height })
  const pixels = pixelmatch(
    padded(a, width, height).data,
    padded(b, width, height).data,
    diff.data,
    width,
    height,
    { threshold: 0.1 }
  )
  const ratio = pixels / (width * height)
  const sizeChanged = a.width !== b.width || a.height !== b.height
  const changed = sizeChanged || ratio > options.tolerance
  if (changed) writeFileSync(options.out, PNG.sync.write(diff))
  const rows = changed ? changedRows(diff) : null
  return { changed, ratio, pixels, sizeChanged, rows }
}
