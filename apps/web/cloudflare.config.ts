import { bindings, defineConfig, triggers } from "cf/config"

export default defineConfig({
  worker: {
    name: "fio",
    compatibilityDate: "2026-12-19",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "src/server.ts",
    observability: {
      enabled: true,
    },
    triggers: [
      triggers.scheduled({
        schedule: "17 3 * * *",
      }),
      triggers.queue({
        maxBatchSize: 10,
        name: "fio-email",
      }),
    ],
    env: {
      BACKUPS: bindings.r2({
        name: "fio-backups",
        jurisdiction: "eu",
      }),
      EMAIL_QUEUE: bindings.queue({
        name: "fio-email",
      }),
      DATABASE_URL: bindings.secret(),
    },
  },
})
