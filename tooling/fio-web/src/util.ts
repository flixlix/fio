export async function inSequence<T>(
  items: readonly T[],
  step: (item: T) => Promise<void>
): Promise<void> {
  const [head = null, ...rest] = items
  if (head === null) return
  await step(head)
  await inSequence(rest, step)
}

async function worker<T, R>(
  queue: T[],
  task: (item: T) => Promise<R>,
  out: R[]
): Promise<void> {
  const item = queue.shift() ?? null
  if (item === null) return
  out.push(await task(item))
  await worker(queue, task, out)
}

export async function pool<T, R>(
  items: readonly T[],
  size: number,
  task: (item: T) => Promise<R>
): Promise<R[]> {
  const queue = [...items]
  const out: R[] = []
  await Promise.all(
    Array.from({ length: size }, async () => {
      await worker(queue, task, out)
    })
  )
  return out
}
