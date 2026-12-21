import type { EmailJob, WorkerEnv } from "./env"

const resendEndpoint = "https://api.resend.com/emails"

export class EmailNotSentError extends Error {
  public constructor(reason: string) {
    super(`Email not sent: ${reason}`)
    this.name = "EmailNotSentError"
  }
}

type EmailEnv = Pick<WorkerEnv, "RESEND_API_KEY" | "EMAIL_FROM">

export function emailReady(env: EmailEnv): boolean {
  return (env.RESEND_API_KEY ?? "") !== ""
}

export async function sendEmail(job: EmailJob, env: EmailEnv): Promise<void> {
  if (!emailReady(env)) throw new EmailNotSentError("RESEND_API_KEY is empty")
  const response = await fetch(resendEndpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY ?? ""}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM ?? "fio <no-reply@fio.how>",
      to: [job.to],
      subject: job.subject,
      text: job.text,
      html: job.html,
    }),
  })
  if (!response.ok) {
    throw new EmailNotSentError(`Resend answered ${String(response.status)}`)
  }
}
