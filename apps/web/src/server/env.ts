import type { Queue, R2Bucket } from "@cloudflare/workers-types/index.ts"

export type EmailJob = {
  to: string
  subject: string
  text: string
}

export type WorkerEnv = {
  BACKUPS: R2Bucket
  EMAIL_QUEUE: Queue<EmailJob>
  DATABASE_URL: string
}
