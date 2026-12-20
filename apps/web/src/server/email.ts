import type { EmailJob, WorkerEnv } from "./env"

const resendEndpoint = "https://api.resend.com/emails"

export class EmailNotSentError extends Error {
  public constructor(status: number) {
    super(`Email provider answered ${String(status)}`)
    this.name = "EmailNotSentError"
  }
}

export async function sendEmail(job: EmailJob, env: WorkerEnv): Promise<void> {
  const key = env.RESEND_API_KEY ?? ""
  if (key === "") return
  const response = await fetch(resendEndpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM ?? "fio <no-reply@fio.app>",
      to: [job.to],
      subject: job.subject,
      text: job.text,
    }),
  })
  if (!response.ok) throw new EmailNotSentError(response.status)
}
