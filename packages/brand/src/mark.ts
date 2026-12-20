export const colors = {
  copper: "#c8622d",
  copperLight: "#e0874f",
  ink: "#0a0a0a",
  paper: "#fafafa",
  indigo: "#432dd7",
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

export const markBounds = (cut: Cut) => {
  const h = cut.stroke / 2
  const left = 13.5 - Math.max(h, cut.dot)
  const right = 51 + h
  const top = 28 - h - 4 - 2 * cut.dot
  const bottom = 51 + h
  return { left, right, top, bottom }
}

export const markViewBox = (cut: Cut) => {
  const b = markBounds(cut)
  const size = Math.max(b.right - b.left, b.bottom - b.top)
  const x = (b.left + b.right - size) / 2
  const y = (b.top + b.bottom - size) / 2
  return { x, y, size }
}

export const wireBody = (tone: Tone, cut: Cut = cuts.regular) => {
  const dotY = 28 - cut.stroke / 2 - 4 - cut.dot
  return (
    `<path d="M13.5 28v14a9 9 0 0 0 9 9h17" fill="none" stroke="${tone.ink}" stroke-width="${cut.stroke}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="39.5" cy="39.5" r="11.5" fill="none" stroke="${tone.ink}" stroke-width="${cut.stroke}"/>` +
    `<circle cx="13.5" cy="${dotY}" r="${cut.dot}" fill="${tone.accent}"/>`
  )
}

export const logomark = (tone: Tone, cut: Cut = cuts.regular) => {
  const v = markViewBox(cut)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.x} ${v.y} ${v.size} ${v.size}" fill="none">${wireBody(tone, cut)}</svg>`
}

export const wordmarkPaths = {
  f: "M0 24.7H7.2V16.9Q7.2 8.3 11.4 4.15Q15.6 0 22.7 0Q26 0 28.5 0.4V8.5H24.3Q20 8.5 18.3 10.55Q16.6 12.6 16.6 16.9V24.7H28.2V32.6H16.6V73.6H7.2V32.6H0Z",
  i: "M35.9 73.6V24.7H45.3V73.6Z",
  o: "M80.2 23.4Q91.2 23.4 98.4 30.6Q105.6 37.8 105.6 49.1Q105.6 60.4 98.4 67.6Q91.2 74.8 80.2 74.8Q69.1 74.8 61.9 67.6Q54.7 60.4 54.7 49.1Q54.7 37.8 61.9 30.6Q69.1 23.4 80.2 23.4ZM68.65 36.6Q64.2 41.4 64.2 49.1Q64.2 56.8 68.65 61.6Q73.1 66.4 80.2 66.4Q87.3 66.4 91.75 61.55Q96.2 56.7 96.2 49.1Q96.2 41.5 91.75 36.65Q87.3 31.8 80.2 31.8Q73.1 31.8 68.65 36.6Z",
  dot: { cx: 40.5, cy: 6.9, r: 6.2 },
  width: 105.6,
  height: 74.8,
  baseline: 73.6,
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

export const lockupLayout = { markScale: 1.4, gap: 18 }

export const lockup = (tone: Tone) => {
  const { markScale, gap } = lockupLayout
  const b = markBounds(cuts.regular)
  const markY = wordmarkPaths.baseline + 0.8 - b.bottom * markScale
  const markTop = markY + b.top * markScale
  const top = Math.min(0, markTop)
  const height = wordmarkPaths.height - top
  const markX = -b.left * markScale
  const wordX = (b.right - b.left) * markScale + gap
  const width = wordX + wordmarkPaths.width
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${width} ${height}" fill="none">` +
    `<g transform="translate(${markX} ${markY}) scale(${markScale})">${wireBody(tone)}</g>` +
    `<g transform="translate(${wordX} 0)">${wordmarkBody(tone)}</g></svg>`
  )
}
