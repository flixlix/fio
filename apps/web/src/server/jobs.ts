import type {
  MessageBatch,
  ScheduledController,
} from "@cloudflare/workers-types/index.ts"
import { nightlyBackup } from "./backup-job"
import { sendEmail } from "./email"
import type { EmailJob, WorkerEnv } from "./env"

type ScheduledJob = (env: WorkerEnv, cron: string) => Promise<void>

const scheduledJobs: ScheduledJob[] = [nightlyBackup]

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
  const failures: unknown[] = []
  await Promise.all(
    batch.messages.map(async (message) => {
      try {
        await sendEmail(message.body, env)
        message.ack()
      } catch (error) {
        failures.push(error)
        message.retry()
      }
    })
  )
  if (failures.length > 0) {
    throw new AggregateError(failures, "Some emails were not sent")
  }
}
