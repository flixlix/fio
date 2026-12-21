export const colors = {
  copper: "#c8622d",
  copperLight: "#e0874f",
  ink: "#0a0a0a",
  paper: "#fafafa",
  sky: "#0069a8",
}

export type Tone = { ink: string; accent: string }

export const tones = {
  light: { ink: colors.ink, accent: colors.copper },
  dark: { ink: colors.paper, accent: colors.copperLight },
  mono: { ink: "currentColor", accent: "currentColor" },
  black: { ink: "#000", accent: "#000" },
} satisfies Record<string, Tone>

export type Cut = { stroke: number; dot: number }

export const cuts = {
  regular: { stroke: 7, dot: 5.5 },
  small: { stroke: 9.5, dot: 6.75 },
} satisfies Record<string, Cut>

const wire = {
  stemX: 13.5,
  stemTop: 28,
  bottom: 51,
  dotGap: 4,
}

export const markBounds = (cut: Cut) => {
  const h = cut.stroke / 2
  const left = wire.stemX - Math.max(h, cut.dot)
  const right = wire.bottom + h
  const top = wire.stemTop - h - wire.dotGap - 2 * cut.dot
  const bottom = wire.bottom + h
  return { left, right, top, bottom }
}

export const markViewBox = (cut: Cut) => {
  const b = markBounds(cut)
  const size = Math.max(b.right - b.left, b.bottom - b.top)
  const x = (b.left + b.right - size) / 2
  const y = (b.top + b.bottom - size) / 2
  return { x, y, size }
}

export const wireShapes = (cut: Cut = cuts.regular) => ({
  path: "M13.5 28v14a9 9 0 0 0 9 9h17",
  ring: { cx: 39.5, cy: 39.5, r: 11.5 },
  dot: {
    cx: wire.stemX,
    cy: wire.stemTop - cut.stroke / 2 - wire.dotGap - cut.dot,
    r: cut.dot,
  },
  stroke: cut.stroke,
})

export const wireBody = (tone: Tone, cut: Cut = cuts.regular) => {
  const w = wireShapes(cut)
  return (
    `<path d="${w.path}" fill="none" stroke="${tone.ink}" stroke-width="${w.stroke}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="${w.ring.cx}" cy="${w.ring.cy}" r="${w.ring.r}" fill="none" stroke="${tone.ink}" stroke-width="${w.stroke}"/>` +
    `<circle cx="${w.dot.cx}" cy="${w.dot.cy}" r="${w.dot.r}" fill="${tone.accent}"/>`
  )
}

export const logomark = (tone: Tone, cut: Cut = cuts.regular) => {
  const v = markViewBox(cut)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.x} ${v.y} ${v.size} ${v.size}" fill="none">${wireBody(tone, cut)}</svg>`
}

export const wordmarkPaths = {
  f: "M7.4 72.5V28H0V19.3H7.4V15.9Q7.4 9.3 11.1 5.4Q14.8 1.5 22.6 1.5H32.1V10.2H24.1Q18 10.2 18 16.5V19.3H31.3V28H18V72.5Z",
  i: "M41.7 72.5V19.3H52.3V72.5Z",
  o: "M87.7 73.7Q80.1 73.7 74.4 70.25Q68.7 66.8 65.6 60.6Q62.5 54.4 62.5 45.9Q62.5 37.4 65.6 31.2Q68.7 25 74.4 21.55Q80.1 18.1 87.7 18.1Q95.3 18.1 101 21.55Q106.7 25 109.8 31.2Q112.9 37.4 112.9 45.9Q112.9 54.4 109.8 60.6Q106.7 66.8 101 70.25Q95.3 73.7 87.7 73.7ZM87.7 64.5Q94.5 64.5 98.2 59.6Q101.9 54.7 101.9 45.9Q101.9 37.2 98.2 32.25Q94.5 27.3 87.7 27.3Q81 27.3 77.25 32.25Q73.5 37.2 73.5 45.9Q73.5 54.7 77.25 59.6Q81 64.5 87.7 64.5Z",
  dot: { cx: 47, cy: 6, r: 6 },
  width: 112.9,
  height: 73.7,
  baseline: 72.5,
}

export const wordmarkBody = (tone: Tone) => {
  const p = wordmarkPaths
  return (
    `<path fill="${tone.ink}" d="${p.f}${p.i}${p.o}"/>` +
    `<circle cx="${p.dot.cx}" cy="${p.dot.cy}" r="${p.dot.r}" fill="${tone.accent}"/>`
  )
}

export const wordmark = (tone: Tone) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wordmarkPaths.width} ${wordmarkPaths.height}">${wordmarkBody(tone)}</svg>`

export const lockupLayout = { markScale: 1.6, gap: 20, overshoot: 0.8 }

export const lockupGeometry = () => {
  const { markScale, gap, overshoot } = lockupLayout
  const b = markBounds(cuts.regular)
  const markY = wordmarkPaths.baseline + overshoot - b.bottom * markScale
  const markTop = markY + b.top * markScale
  const top = Math.min(0, markTop)
  const height = wordmarkPaths.height - top
  const markX = -b.left * markScale
  const wordX = (b.right - b.left) * markScale + gap
  const width = wordX + wordmarkPaths.width
  return { markScale, markX, markY, wordX, top, width, height }
}

export const lockup = (tone: Tone) => {
  const { markScale, markX, markY, wordX, top, width, height } =
    lockupGeometry()
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${width} ${height}" fill="none">` +
    `<g transform="translate(${markX} ${markY}) scale(${markScale})">${wireBody(tone)}</g>` +
    `<g transform="translate(${wordX} 0)">${wordmarkBody(tone)}</g></svg>`
  )
}
