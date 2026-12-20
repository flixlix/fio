import { colors, lockup, tones, wireBody } from "./mark.ts"

export const ogSize = { width: 1200, height: 630 }

export type SiteOgInput = {
  name: string
  breakers: number
  ports?: number
  rooms?: number
}

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

const truncate = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

const nameSize = (name: string) => {
  if (name.length <= 14) return 104
  if (name.length <= 22) return 84
  return 64
}

const embed = (svg: string, x: number, y: number, height: number) => {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 1 1"
  const [, , w = 1, h = 1] = viewBox.split(" ").map(Number)
  const width = (w / h) * height
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")
  return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}">${inner}</svg>`
}

const frame = (content: string) => {
  const { width, height } = ogSize
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="${width}" height="${height}" fill="${colors.paper}"/>` +
    `<g transform="translate(770 104) scale(7.5)">${wireBody({ ink: "#e9e9e9", accent: colors.copper })}</g>` +
    embed(lockup(tones.light), 80, 72, 56) +
    content +
    `</svg>`
  )
}

const font = `font-family="Geist, sans-serif"`

export const defaultOgImage = () =>
  frame(
    `<text x="80" y="300" ${font} font-size="76" font-weight="600" letter-spacing="-2.5" fill="${colors.ink}">Know what every</text>` +
      `<text x="80" y="386" ${font} font-size="76" font-weight="600" letter-spacing="-2.5" fill="${colors.ink}">breaker feeds.</text>` +
      `<text x="80" y="460" ${font} font-size="28" font-weight="400" fill="#525252">Your electrical panel and network cabinet, mapped.</text>`
  )

export const siteOgImage = ({ name, breakers, ports, rooms }: SiteOgInput) => {
  const title = escape(truncate(name.trim() || "Untitled", 32))
  const stats = [
    plural(breakers, "breaker", "breakers"),
    ports === undefined ? null : plural(ports, "port", "ports"),
    rooms === undefined ? null : plural(rooms, "room", "rooms"),
  ].filter((stat): stat is string => stat !== null)
  const size = nameSize(title)
  return frame(
    `<text x="80" y="${250 + size * 0.75}" ${font} font-size="${size}" font-weight="600" letter-spacing="${-size * 0.03}" fill="${colors.ink}">${title}</text>` +
      `<text x="80" y="${250 + size * 0.75 + 74}" ${font} font-size="34" font-weight="500" fill="#525252">${escape(stats.join("  ·  "))}</text>`
  )
}
