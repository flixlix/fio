import type { Queue, R2Bucket } from "@cloudflare/workers-types/index.ts"

export type EmailJob = {
  to: string
  subject: string
  text: string
  html: string
}

export type WorkerEnv = {
  BACKUPS: R2Bucket
  EMAIL_QUEUE: Queue<EmailJob>
  DATABASE_URL?: string
  BETTER_AUTH_SECRET?: string
  BETTER_AUTH_URL: string
  AUTH_EMAIL_PASSWORD?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  APPLE_CLIENT_ID?: string
  APPLE_CLIENT_SECRET?: string
  APPLE_TEAM_ID?: string
  APPLE_KEY_ID?: string
  APPLE_APP_BUNDLE_ID?: string
  RESEND_API_KEY?: string
  EMAIL_FROM?: string
  SENTRY_DSN?: string
  ANTHROPIC_API_KEY?: string
}
