import { colors, filledLogo, paths, unlitOpacity } from "./mark.ts"

export const ogSize = { width: 1200, height: 630 }

export type SiteOgInput = {
  name: string
  breakers: number
  ports?: number
  rooms?: number
}

const layout = {
  margin: 80,
  logo: { y: 72, height: 56 },
  mark: { x: 820, y: 96, scale: 3.4, ink: "#e3edf3" },
  muted: "#525252",
  font: `font-family="Geist, sans-serif"`,
  headline: { size: 76, tracking: -2.5, first: 300, second: 386, tagline: 460 },
  tagline: { size: 28 },
  site: {
    top: 250,
    baselineRatio: 0.75,
    trackingRatio: -0.03,
    statsGap: 74,
    statsSize: 34,
    maxName: 32,
  },
  nameSizes: [
    { maxLength: 14, size: 104 },
    { maxLength: 22, size: 84 },
  ],
  fallbackNameSize: 64,
}

const entities: [string, string][] = [
  ["&", "&amp;"],
  ["<", "&lt;"],
  [">", "&gt;"],
  ['"', "&quot;"],
]

const escape = (value: string) => {
  let result = value
  for (const [char, entity] of entities) {
    result = result.replaceAll(char, entity)
  }
  return result
}

const truncate = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

const nameSize = (name: string) =>
  layout.nameSizes.find(({ maxLength }) => name.length <= maxLength)?.size ??
  layout.fallbackNameSize

type Placement = { svg: string; x: number; y: number; height: number }

const embed = ({ svg, x, y, height }: Placement) => {
  const viewBox =
    /viewBox="(?<box>[^"]+)"/u.exec(svg)?.groups?.["box"] ?? "0 0 1 1"
  const box = viewBox.split(" ").map(Number)
  const boxWidth = box[2] ?? 1
  const boxHeight = box[3] ?? 1
  const width = (boxWidth / boxHeight) * height
  const inner = svg.replace(/^<svg[^>]*>/u, "").replace(/<\/svg>$/u, "")
  return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}">${inner}</svg>`
}

const frame = (content: string) => {
  const { width, height } = ogSize
  const { mark, logo, margin } = layout
  const logoSvg = embed({
    svg: filledLogo(colors.primary, "og-tile"),
    x: margin,
    y: logo.y,
    height: logo.height,
  })
  const markSvg =
    `<g transform="translate(-40 -29)"><path fill="${mark.ink}" fill-opacity="${unlitOpacity.plain}" d="${paths.unlit}"/>` +
    `<path fill="${mark.ink}" d="${paths.live}"/></g>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="${colors.paper}"/>`,
    `<g transform="translate(${mark.x} ${mark.y}) scale(${mark.scale})">${markSvg}</g>`,
    logoSvg,
    content,
    `</svg>`,
  ].join("")
}

export const defaultOgImage = () => {
  const { font, headline, margin, muted, tagline } = layout
  return frame(
    [
      `<text x="${margin}" y="${headline.first}" ${font} font-size="${headline.size}" font-weight="600" letter-spacing="${headline.tracking}" fill="${colors.ink}">Know what every</text>`,
      `<text x="${margin}" y="${headline.second}" ${font} font-size="${headline.size}" font-weight="600" letter-spacing="${headline.tracking}" fill="${colors.ink}">breaker feeds.</text>`,
      `<text x="${margin}" y="${headline.tagline}" ${font} font-size="${tagline.size}" font-weight="400" fill="${muted}">Your electrical panel and network cabinet, mapped.</text>`,
    ].join("")
  )
}

export const siteOgImage = ({ name, breakers, ports, rooms }: SiteOgInput) => {
  const { font, margin, muted, site } = layout
  const title = escape(truncate(name.trim() || "Untitled", site.maxName))
  const stats = [plural(breakers, "breaker", "breakers")]
  if (typeof ports === "number") stats.push(plural(ports, "port", "ports"))
  if (typeof rooms === "number") stats.push(plural(rooms, "room", "rooms"))
  const size = nameSize(title)
  const titleY = site.top + size * site.baselineRatio
  return frame(
    [
      `<text x="${margin}" y="${titleY}" ${font} font-size="${size}" font-weight="600" letter-spacing="${size * site.trackingRatio}" fill="${colors.ink}">${title}</text>`,
      `<text x="${margin}" y="${titleY + site.statsGap}" ${font} font-size="${site.statsSize}" font-weight="500" fill="${muted}">${escape(stats.join("  ·  "))}</text>`,
    ].join("")
  )
}
