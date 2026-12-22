import { proposeCorrection } from "./ai-corrections"
import { proposeSwitch } from "./ai-switches"
import { proposePorts } from "./ai-ports"
import { splitClauses } from "./ai-text"
import type { AiEditProposal, AiEditRequest, AiEditor } from "./ai-types"
import { applyOps } from "./ops"
import type { Op } from "./op-types"
import type { Site } from "./schema"

export { guessThingKind } from "./ai-text"
export type { AiEditProposal, AiEditRequest, AiEditor } from "./ai-types"

const DEFAULT_DELAY_MS = 450

function workingSite(site: Site, ops: Op[]): Site {
  try {
    return applyOps(site, ops)
  } catch {
    return site
  }
}

function proposeClause(
  request: AiEditRequest,
  clause: string,
  out: AiEditProposal
) {
  const site = workingSite(request.site, out.ops)
  const ctx = { site, clause, out, cabinetId: request.cabinetId ?? null }
  if (proposePorts(ctx)) return
  const panel =
    site.panels.find((p) => p.id === request.panelId) ?? site.panels[0]
  if (panel && proposeCorrection({ ...ctx, panel })) return
  if (panel && proposeSwitch({ ...ctx, panel })) return
  out.notes.push(`Couldn't tell which breaker or port “${clause}” is about.`)
}

export function proposeEdits(request: AiEditRequest): AiEditProposal {
  const out: AiEditProposal = { ops: [], changes: [], notes: [] }
  for (const clause of splitClauses(request.text)) {
    proposeClause(request, clause, out)
  }
  return out
}

async function wait(ms: number, signal?: AbortSignal): Promise<boolean> {
  const { promise, resolve, reject } = Promise.withResolvers<boolean>()
  const timer = setTimeout(() => {
    resolve(true)
  }, ms)
  signal?.addEventListener(
    "abort",
    () => {
      clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    },
    { once: true }
  )
  await promise
  return true
}

export function createMockAiEditor(
  options: { delayMs?: number } = {}
): AiEditor {
  const delay = options.delayMs ?? DEFAULT_DELAY_MS
  return {
    propose: async (request) => {
      await wait(delay, request.signal)
      return proposeEdits(request)
    },
  }
}
