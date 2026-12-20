import type { WorkerEnv } from "./env"

let current: WorkerEnv | null = null

export function bindWorkerEnv(env: WorkerEnv): void {
  current = env
}

export function workerEnv(): WorkerEnv {
  if (!current) throw new Error("Worker bindings are not available here")
  return current
}
