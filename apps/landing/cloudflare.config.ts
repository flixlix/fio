import { bindings, defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "fio-landing",
    compatibilityDate: "2026-12-19",
    entrypoint: "src/worker.ts",
    workersDev: false,
    previewUrls: false,
    assets: {
      htmlHandling: "drop-trailing-slash",
      notFoundHandling: "none",
    },
    env: {
      APP_ORIGIN: bindings.text("https://app.fio.luca-felix.com"),
    },
  },
})
