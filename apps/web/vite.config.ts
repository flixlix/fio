import { defineConfig, lazyPlugins } from "vite-plus"
import { cloudflare } from "@cloudflare/vite-plugin"
import { devtools } from "@tanstack/devtools-vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

function appPlugins() {
  return [
    devtools(),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ]
}

const config = defineConfig(({ mode }) => ({
  resolve: { tsconfigPaths: true },
  plugins: lazyPlugins(() => (mode === "test" ? [] : appPlugins())),
}))

export default config
