import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { chromium } from "playwright-core"
import { renderToStaticMarkup } from "react-dom/server"
import { Illustration } from "#illustration"

import { layers } from "./layers.ts"

const catalog = path.resolve(
  "../../apps/ios/Shared/Resources/Assets.xcassets/Illustrations"
)
const info = { author: "xcode", version: 1 }
const dark = [{ appearance: "luminosity", value: "dark" }]

const writeJson = (dir: string, data: object) => {
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    path.join(dir, "Contents.json"),
    `${JSON.stringify(data, null, 2)}\n`
  )
}

const font = readFileSync(
  createRequire(import.meta.url).resolve(
    "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"
  )
).toString("base64")
const styles = ["palette", "styles"]
  .map((name) => readFileSync(`src/${name}.css`, "utf8"))
  .join("\n")
  .replaceAll(/@import .*;/gu, "")
const pageCss = `
  @font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(data:font/woff2;base64,${font}); }
  ${styles}
  body { margin: 0; }
  .art { width: 100vw; background: none; }`

rmSync(catalog, { recursive: true, force: true })
writeJson(catalog, { info })

const { FIO_WEB_CHROMIUM: executablePath = "" } = process.env
const browser = await chromium.launch(
  executablePath === "" ? {} : { executablePath }
)

async function shoot(file: string, html: string) {
  const page = await browser.newPage({
    viewport: { width: 400, height: 225 },
    deviceScaleFactor: 3,
  })
  await page.setContent(html)
  await page.evaluate(`document.fonts.load('1em "Geist Variable"')`)
  await page.screenshot({ path: file, omitBackground: true })
  await page.close()
}

await Promise.all(
  layers.flatMap(({ name, scene, css }) => {
    const dir = path.join(catalog, `${name}.imageset`)
    const image = { idiom: "universal", scale: "3x" }
    writeJson(dir, {
      images: [
        { filename: `${name}-light.png`, ...image },
        { appearances: dark, filename: `${name}-dark.png`, ...image },
      ],
      info,
    })
    const art = renderToStaticMarkup(<Illustration name={scene} />)
    return ["light", "dark"].map(async (theme) => {
      await shoot(
        path.join(dir, `${name}-${theme}.png`),
        `<html class="${theme}"><style>${pageCss}${css}</style>${art}</html>`
      )
    })
  })
)

await browser.close()
