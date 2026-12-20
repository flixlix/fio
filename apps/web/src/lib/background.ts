export function background(task: Promise<unknown>) {
  task.catch((error: unknown) => {
    globalThis.reportError(error)
  })
}
