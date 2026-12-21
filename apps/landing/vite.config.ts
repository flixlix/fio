import { readFile } from "node:fs/promises"
import { build, defineConfig, lazyPlugins } from "vite-plus"
import type { Plugin } from "vite-plus"
import { cloudflare } from "@cloudflare/vite-plugin"
import viteReact from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

const prerenderConfig = new URL("vite.prerender.config.ts", import.meta.url)
const prerenderScript = new URL(".prerender/prerender.js", import.meta.url)
const prerendered = new URL(".prerender/landing.html", import.meta.url)

async function renderLanding(): Promise<string> {
  await build({ configFile: prerenderConfig.pathname, logLevel: "warn" })
  await import(prerenderScript.href)
  return readFile(prerendered, "utf8")
}

const prerender: Plugin = {
  name: "landing-prerender",
  apply: "build",
  transformIndexHtml: async (html) =>
    html.replace("<!--landing-->", await renderLanding()),
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: lazyPlugins(() => [
    cloudflare(),
    tailwindcss(),
    viteReact(),
    prerender,
  ]),
})
