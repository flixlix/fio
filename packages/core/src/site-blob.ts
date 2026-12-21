import { seeded } from "./diff-mutate"

export type SiteBlob = {
  path: string
  angle: number
}

export const SITE_BLOB_SIZE = 40

const steps = 32
const wobble = 0.14
const turn = Math.PI * 2
const fullCircle = 360
const margin = 1.5
const hashBase = 31
const hashModulus = 2_147_483_647
const tangent = 6
const precision = 100
const second = { harmonic: 2, floor: 0.4, spread: 0.6 }
const third = { harmonic: 3, floor: 0.2, spread: 0.6 }

type Point = readonly [number, number]

function hash(text: string): number {
  let h = 0
  for (const ch of text) {
    h = (h * hashBase + (ch.codePointAt(0) ?? 0)) % hashModulus
  }
  return h
}

const round = (n: number) => Math.round(n * precision) / precision

function curve(points: Point[]): string {
  const at = (i: number): Point => points[(i + steps) % steps] ?? [0, 0]
  const [startX, startY] = at(0)
  let path = `M${round(startX)} ${round(startY)}`
  for (let i = 0; i < steps; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [
      p1[0] + (p2[0] - p0[0]) / tangent,
      p1[1] + (p2[1] - p0[1]) / tangent,
    ]
    const c2 = [
      p2[0] - (p3[0] - p1[0]) / tangent,
      p2[1] - (p3[1] - p1[1]) / tangent,
    ]
    path += `C${[...c1, ...c2, ...p2].map((n) => round(n)).join(" ")}`
  }
  return `${path}Z`
}

export function siteBlob(siteId: string): SiteBlob {
  const draw = seeded(hash(siteId))
  const wave = (spec: typeof second) => ({
    harmonic: spec.harmonic,
    size: wobble * (spec.floor + draw() * spec.spread),
    phase: draw() * turn,
  })
  const waves = [wave(second), wave(third)]
  const angle = Math.floor(draw() * fullCircle)
  const radii = Array.from({ length: steps }, (_, i) =>
    waves.reduce(
      (r, w) =>
        r + w.size * Math.sin(w.harmonic * (i / steps) * turn + w.phase),
      1
    )
  )
  const centre = SITE_BLOB_SIZE / 2
  const scale = (centre - margin) / Math.max(...radii)
  const points = radii.map((r, i): Point => {
    const t = (i / steps) * turn
    return [centre + Math.cos(t) * r * scale, centre + Math.sin(t) * r * scale]
  })
  return { path: curve(points), angle }
}
