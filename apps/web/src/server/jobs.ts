import type {
  MessageBatch,
  ScheduledController,
} from "@cloudflare/workers-types/index.ts"
import type { EmailJob, WorkerEnv } from "./env"

export type ScheduledJob = (env: WorkerEnv, cron: string) => Promise<void>

export type EmailSender = (job: EmailJob, env: WorkerEnv) => Promise<void>

const scheduledJobs: ScheduledJob[] = []

let sendEmail: EmailSender | null = null

export function registerScheduledJob(job: ScheduledJob): void {
  scheduledJobs.push(job)
}

export function registerEmailSender(sender: EmailSender): void {
  sendEmail = sender
}

export async function runScheduled(
  controller: ScheduledController,
  env: WorkerEnv
): Promise<void> {
  await Promise.all(
    scheduledJobs.map(async (job) => {
      await job(env, controller.cron)
    })
  )
}

export async function runEmailBatch(
  batch: MessageBatch<EmailJob>,
  env: WorkerEnv
): Promise<void> {
  const sender = sendEmail
  if (!sender) {
    batch.retryAll()
    return
  }
  await Promise.all(
    batch.messages.map(async (message) => {
      try {
        await sender(message.body, env)
        message.ack()
      } catch {
        message.retry()
      }
    })
  )
}
