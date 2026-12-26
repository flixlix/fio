import { bindings, defineConfig, triggers } from "cf/config"

const previewTarget = "preview"

const production = {
  name: "fio",
  backups: "fio-backups",
  email: "fio-email",
  previewUrls: false,
  domains: ["app.fio.how"],
  triggers: [
    triggers.scheduled({
      schedule: "17 3 * * *",
    }),
    triggers.queue({
      maxBatchSize: 10,
      name: "fio-email",
    }),
  ],
}

const preview = {
  name: "fio-preview",
  backups: "fio-preview-backups",
  email: "fio-email-preview",
  previewUrls: true,
  domains: [],
  triggers: [],
}

const target =
  process.env["FIO_DEPLOY_TARGET"] === previewTarget ? preview : production

export default defineConfig({
  worker: {
    name: target.name,
    compatibilityDate: "2026-12-19",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "src/server.ts",
    observability: {
      enabled: true,
    },
    workersDev: true,
    previewUrls: target.previewUrls,
    domains: target.domains,
    triggers: target.triggers,
    env: {
      BACKUPS: bindings.r2({
        name: target.backups,
        jurisdiction: "eu",
      }),
      EMAIL_QUEUE: bindings.queue({
        name: target.email,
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
      ANTHROPIC_API_KEY: bindings.secret(),
    },
  },
})
