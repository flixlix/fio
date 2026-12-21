import { readFileSync, writeFileSync } from "node:fs"

import { PNG } from "pngjs"

import type { Box } from "./diff"
import { viewports } from "./types"
import type { Screen } from "./verdict"

export const scale = 2
const margin = 48 * scale
const tallest = 1.5

function window(screen: Screen, height: number) {
  const view = viewports[screen.after.variant.viewport].height * scale
  const rows: Box = screen.diff?.rows ?? { top: 0, bottom: view }
  const span = Math.min(
    Math.max(rows.bottom - rows.top + margin * 2, view),
    view * tallest
  )
  const top = Math.max(0, Math.min(rows.top - margin, height - span))
  return { top, span: Math.min(span, height - top) }
}

function cut(file: string, area: { top: number; span: number }) {
  const image = PNG.sync.read(readFileSync(file))
  const top = Math.min(area.top, Math.max(0, image.height - 1))
  const span = Math.max(1, Math.min(area.span, image.height - top))
  const out = new PNG({ width: image.width, height: span })
  PNG.bitblt(image, out, 0, top, image.width, span, 0, 0)
  const target = file.replace(/\.png$/u, ".crop.png")
  writeFileSync(target, PNG.sync.write(out))
  return target
}

export function cropPair(screen: Screen) {
  const after = PNG.sync.read(readFileSync(screen.after.file))
  const area = window(screen, after.height)
  return {
    before: screen.before ? cut(screen.before.file, area) : null,
    after: cut(screen.after.file, area),
  }
}
