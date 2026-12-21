import { readFileSync } from "node:fs"
import { defineConfig, lazyPlugins } from "vite-plus"
import type { Plugin } from "vite-plus"
import { cloudflare } from "@cloudflare/vite-plugin"
import viteReact from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

const prerendered = new URL(".prerender/landing.html", import.meta.url)

const prerender: Plugin = {
  name: "landing-prerender",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace("<!--landing-->", readFileSync(prerendered, "utf8")),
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
