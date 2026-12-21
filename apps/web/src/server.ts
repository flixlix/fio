import type {
  ExecutionContext,
  MessageBatch,
  ScheduledController,
} from "@cloudflare/workers-types/index.ts"
import { withSentry } from "@sentry/cloudflare"
import handler from "@tanstack/react-start/server-entry"
import { hostRedirect } from "./lib/hosts"
import type { EmailJob, WorkerEnv } from "./server/env"
import { runEmailBatch, runScheduled } from "./server/jobs"
import { routeRequest } from "./server/router"

const temporary = 307

const worker = {
  fetch: async (
    request: Request,
    env: WorkerEnv,
    context: ExecutionContext
  ): Promise<Response> => {
    const moved = hostRedirect(new URL(request.url))
    if (moved !== null) return Response.redirect(moved, temporary)
    const routed = await routeRequest(request, {
      env,
      keepAlive: (work) => {
        context.waitUntil(work)
      },
    })
    if (routed) return routed
    const response = await handler.fetch(request)
    return response
  },
  scheduled: async (controller: ScheduledController, env: WorkerEnv) => {
    await runScheduled(controller, env)
  },
  queue: async (batch: MessageBatch<EmailJob>, env: WorkerEnv) => {
    await runEmailBatch(batch, env)
  },
}

const tracesSampleRate = 0.1

export default withSentry(
  (env: WorkerEnv) => ({
    dsn: env.SENTRY_DSN ?? "",
    enabled: (env.SENTRY_DSN ?? "") !== "",
    tracesSampleRate,
  }),
  worker
)
