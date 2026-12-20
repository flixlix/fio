import { readFileSync, writeFileSync } from "node:fs"

import pixelmatch from "pixelmatch"
import { PNG } from "pngjs"

export type DiffResult = {
  changed: boolean
  ratio: number
  pixels: number
  sizeChanged: boolean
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
  return { changed, ratio, pixels, sizeChanged }
}
