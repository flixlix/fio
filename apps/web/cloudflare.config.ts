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
      BETTER_AUTH_SECRET: bindings.secret(),
      BETTER_AUTH_URL: bindings.secret(),
      AUTH_EMAIL_PASSWORD: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      APPLE_CLIENT_ID: bindings.secret(),
      APPLE_CLIENT_SECRET: bindings.secret(),
      APPLE_APP_BUNDLE_ID: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
      EMAIL_FROM: bindings.secret(),
      SENTRY_DSN: bindings.secret(),
    },
  },
})
