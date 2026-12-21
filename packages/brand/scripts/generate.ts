import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { Resvg } from "@resvg/resvg-js"
import {
  colors,
  cuts,
  lockup,
  logomark,
  markViewBox,
  tones,
  wireBody,
  wordmark,
} from "@workspace/brand/mark"
import type { Cut, Tone } from "@workspace/brand/mark"
import { defaultOgImage, siteOgImage } from "@workspace/brand/og"

import { ico, rgbPng } from "./encode.ts"

const root = path.join(import.meta.dirname, "..")
const publicDir = path.join(root, "../../apps/web/public")
const geistDir = path.join(root, "node_modules/geist/dist/fonts/geist-sans")
const fontFiles = ["Regular", "Medium", "SemiBold"].map((weight) =>
  path.join(geistDir, `Geist-${weight}.ttf`)
)

const write = (file: string, data: string | Buffer) => {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, data)
}

const png = (svg: string, width: number) => {
  const image = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Geist" },
  }).render()
  const { pixels } = image
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] !== 255) return image.asPng()
  }
  return rgbPng(image.width, image.height, pixels)
}

type TileOptions = {
  tone: Tone
  background?: string | undefined
  scale: number
  cut?: Cut
  radius?: number
}

const tile = ({
  tone,
  background,
  scale,
  cut = cuts.regular,
  radius = 0,
}: TileOptions) => {
  const v = markViewBox(cut)
  const size = v.size / scale
  const x = v.x - (size - v.size) / 2
  const y = v.y - (size - v.size) / 2
  const bg =
    typeof background === "string"
      ? `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius * size}" fill="${background}"/>`
      : ""
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${size} ${size}">${bg}${wireBody(tone, cut)}</svg>`
}

const variants = {
  "": tones.light,
  "-dark": tones.dark,
  "-mono": tones.mono,
}

for (const [suffix, tone] of Object.entries(variants)) {
  write(path.join(root, `svg/logomark${suffix}.svg`), logomark(tone))
  write(
    path.join(root, `svg/logomark-small${suffix}.svg`),
    logomark(tone, cuts.small)
  )
  write(path.join(root, `svg/wordmark${suffix}.svg`), wordmark(tone))
  write(path.join(root, `svg/lockup${suffix}.svg`), lockup(tone))
}

const small = markViewBox(cuts.small)
const faviconBody = wireBody(
  { ink: "var(--i)", accent: "var(--d)" },
  cuts.small
)
  .replaceAll('stroke="var(--i)"', 'class="i"')
  .replaceAll('fill="var(--d)"', 'class="d"')
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${small.x} ${small.y} ${small.size} ${small.size}" fill="none"><style>.i{stroke:${colors.ink}}.d{fill:${colors.copper}}@media (prefers-color-scheme:dark){.i{stroke:${colors.paper}}.d{fill:${colors.copperLight}}}</style>${faviconBody}</svg>`
write(path.join(publicDir, "favicon.svg"), faviconSvg)

const icoSizes = [16, 32, 48]
write(
  path.join(publicDir, "favicon.ico"),
  ico(
    icoSizes.map((size) => ({
      size,
      data: png(
        tile({
          tone: tones.light,
          background: "#ffffff",
          scale: 0.86,
          cut: cuts.small,
          radius: 0.2,
        }),
        size
      ),
    }))
  )
)

const appIcon = (tone: Tone, background?: string) =>
  tile({ tone, background, scale: 0.6 })

write(
  path.join(publicDir, "apple-touch-icon.png"),
  png(appIcon(tones.light, "#ffffff"), 180)
)
for (const size of [192, 512]) {
  write(
    path.join(publicDir, `icon-${size}.png`),
    png(appIcon(tones.light, "#ffffff"), size)
  )
  write(
    path.join(publicDir, `icon-maskable-${size}.png`),
    png(tile({ tone: tones.light, background: "#ffffff", scale: 0.46 }), size)
  )
}

write(
  path.join(publicDir, "site.webmanifest"),
  `${JSON.stringify(
    {
      name: "fio",
      short_name: "fio",
      description: "Your electrical panel and network cabinet, mapped.",
      start_url: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [
        {
          src: "/icon-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/icon-maskable-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "maskable",
        },
        {
          src: "/icon-maskable-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    null,
    2
  )}\n`
)

const ios = {
  "AppIcon-1024.png": appIcon(tones.light, "#ffffff"),
  "AppIcon-1024-dark.png": appIcon(tones.dark),
  "AppIcon-1024-tinted.png": appIcon(
    { ink: "#ffffff", accent: "#9a9a9a" },
    "#000000"
  ),
}
for (const [name, svg] of Object.entries(ios)) {
  write(path.join(root, `ios/${name.replace(".png", ".svg")}`), svg)
  write(path.join(root, `ios/${name}`), png(svg, 1024))
}

write(path.join(publicDir, "og.png"), png(defaultOgImage(), 1200))
write(path.join(root, "og/og-default.svg"), defaultOgImage())
const example = siteOgImage({
  name: "Casa Rossi",
  breakers: 18,
  ports: 24,
  rooms: 9,
})
write(path.join(root, "og/og-site-example.svg"), example)
write(path.join(root, "og/og-site-example.png"), png(example, 1200))
