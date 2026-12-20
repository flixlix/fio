import type {
  MessageBatch,
  ScheduledController,
} from "@cloudflare/workers-types/index.ts"
import handler from "@tanstack/react-start/server-entry"
import type { EmailJob, WorkerEnv } from "./server/env"
import { runEmailBatch, runScheduled } from "./server/jobs"
import { healthResponse } from "./server/health"
import { bindWorkerEnv } from "./server/runtime"

const worker = {
  fetch: async (request: Request, env: WorkerEnv): Promise<Response> => {
    bindWorkerEnv(env)
    if (new URL(request.url).pathname === "/api/health") {
      return healthResponse(env)
    }
    const response = await handler.fetch(request)
    return response
  },
  scheduled: async (controller: ScheduledController, env: WorkerEnv) => {
    bindWorkerEnv(env)
    await runScheduled(controller, env)
  },
  queue: async (batch: MessageBatch<EmailJob>, env: WorkerEnv) => {
    bindWorkerEnv(env)
    await runEmailBatch(batch, env)
  },
}

export default worker
