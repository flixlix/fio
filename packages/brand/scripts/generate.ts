import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { Resvg } from "@resvg/resvg-js"
import {
  appIcon,
  colors,
  filledLogo,
  iconBackgrounds,
  tileMark,
} from "@workspace/brand/mark"
import { emailLogo } from "@workspace/brand/email"
import { defaultOgImage, siteOgImage } from "@workspace/brand/og"

import { ico } from "./encode.ts"

const root = path.join(import.meta.dirname, "..")
const publicDir = path.join(root, "../../apps/web/public")
const appIconDir = path.join(
  root,
  "../../apps/ios/Shared/Resources/Assets.xcassets/AppIcon.appiconset"
)
const geistDir = path.join(root, "node_modules/geist/dist/fonts/geist-sans")
const fontFiles = ["Regular", "Medium", "SemiBold"].map((weight) =>
  path.join(geistDir, `Geist-${weight}.ttf`)
)

const write = (file: string, data: string | Buffer) => {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, data)
}

const png = (svg: string, width: number) =>
  new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Geist" },
  })
    .render()
    .asPng()

const icons = {
  "AppIcon-1024": appIcon(iconBackgrounds.light, "#ffffff"),
  "AppIcon-1024-dark": appIcon(iconBackgrounds.dark, colors.primaryDark),
  "AppIcon-1024-tinted": appIcon(iconBackgrounds.tinted, "#ffffff"),
}
for (const [name, svg] of Object.entries(icons)) {
  write(path.join(root, `ios/${name}.svg`), svg)
  write(path.join(appIconDir, `${name}.png`), png(svg, 1024))
}

write(path.join(publicDir, "favicon.svg"), tileMark("f"))
write(
  path.join(publicDir, "favicon.ico"),
  ico([16, 32, 48].map((size) => ({ size, data: png(tileMark("f"), size) })))
)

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
      theme_color: colors.primary,
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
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

write(
  path.join(publicDir, emailLogo.light),
  png(filledLogo(colors.primary, "e"), emailLogo.width * 3)
)
write(
  path.join(publicDir, emailLogo.dark),
  png(filledLogo(colors.primaryDark, "e"), emailLogo.width * 3)
)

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
