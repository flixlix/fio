import type { ApplyOpsResult, RepositoryEvent, Site } from "@workspace/core"
import type { ApiClient } from "./api"
import { ApiError } from "./api-error"
import { OfflineError } from "./errors"
import type { LocalCache, OutboxEntry } from "./cache"

export type SyncConflict = {
  siteId: string
  clientMutationId: string
  error: string
  server: Site
}

export type FlushContext = {
  api: ApiClient
  cache: LocalCache
  emit: (event: RepositoryEvent) => void
  conflict: (conflict: SyncConflict) => void
  waiting: Set<string>
  outcomes: Map<string, ApplyOpsResult>
}

const notFound = 404

async function sendReplace(context: FlushContext, entry: OutboxEntry) {
  if (entry.kind !== "replace") return
  try {
    const saved = await context.api.replaceSite(entry.site)
    context.cache.writeSite(saved)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== notFound) throw error
    const created = await context.api.createSite(entry.site)
    context.cache.writeSite(created)
  }
}

async function sendOps(context: FlushContext, entry: OutboxEntry) {
  if (entry.kind !== "ops") return
  const result = await context.api.postOps(entry.siteId, entry.request)
  const { clientMutationId } = entry.request
  if (context.waiting.has(clientMutationId)) {
    context.outcomes.set(clientMutationId, result)
  }
  if ("conflict" in result) {
    context.cache.writeSite(result.conflict.site)
    context.conflict({
      siteId: entry.siteId,
      clientMutationId,
      error: result.conflict.error,
      server: result.conflict.site,
    })
    return
  }
  context.cache.writeSite(result.site)
}

async function sendEntry(
  context: FlushContext,
  entry: OutboxEntry
): Promise<"sent" | "offline"> {
  try {
    await (entry.kind === "ops"
      ? sendOps(context, entry)
      : sendReplace(context, entry))
    return "sent"
  } catch (error) {
    if (error instanceof OfflineError) return "offline"
    if (error instanceof ApiError) return "sent"
    throw error
  }
}

export async function flushOutbox(context: FlushContext): Promise<void> {
  const [head] = context.cache.readOutbox()
  if (!head) return
  const result = await sendEntry(context, head)
  if (result === "offline") return
  const [current, ...later] = context.cache.readOutbox()
  if (JSON.stringify(current) === JSON.stringify(head)) {
    context.cache.writeOutbox(later)
  }
  const siteId = head.kind === "ops" ? head.siteId : head.site.id
  const site = context.cache.readSite(siteId)
  if (site) context.emit({ type: "saved", site })
  await flushOutbox(context)
}
