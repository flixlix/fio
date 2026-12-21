import { defineConfig } from "vite-plus"
import viteReact from "@vitejs/plugin-react"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [viteReact()],
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    ssr: "src/prerender.tsx",
    outDir: ".prerender",
    emptyOutDir: true,
  },
})
