import * as React from "react"
import type { AiEditProposal, Site } from "@workspace/core"
import { useEditor } from "@/lib/editor"
import { getAiEditor } from "@/lib/repository"
import { hasText } from "@/lib/search-params"

const mentionsTarget = /\b(?:[A-Z]{1,4}\d{1,3}|ports?\s*\d+)\b/iu

export type Scope = {
  scopeCode?: string
  panelId?: string
  cabinetId?: string
}

const failed: AiEditProposal = {
  ops: [],
  changes: [],
  notes: ["Something went wrong. Try again."],
}

export function plural(n: number) {
  return n === 1 ? "" : "s"
}

function promptFor(value: string, scopeCode?: string) {
  const scoped = hasText(scopeCode) && !mentionsTarget.test(value)
  return scoped ? `${scopeCode ?? ""} is ${value}` : value
}

function scopeOf({ panelId, cabinetId }: Scope) {
  return {
    ...(typeof panelId === "string" ? { panelId } : {}),
    ...(typeof cabinetId === "string" ? { cabinetId } : {}),
  }
}

function isAbort(error: unknown) {
  return error instanceof Error && error.name === "AbortError"
}

async function ask(
  site: Site,
  text: string,
  { signal, ...scope }: Scope & { signal: AbortSignal }
) {
  try {
    return await getAiEditor().propose({
      site,
      text,
      signal,
      ...scopeOf(scope),
    })
  } catch (error) {
    return isAbort(error) ? null : failed
  }
}

export function useProposal(scope: Scope) {
  const { site, run } = useEditor()
  const [text, setText] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [proposal, setProposal] = React.useState<AiEditProposal | null>(null)
  const abort = React.useRef<AbortController | null>(null)

  React.useEffect(
    () => () => {
      abort.current?.abort()
    },
    []
  )

  const submit = async () => {
    const value = text.trim()
    if (value === "" || pending) return
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setPending(true)
    setProposal(null)
    const result = await ask(site, promptFor(value, scope.scopeCode), {
      ...scope,
      signal: controller.signal,
    })
    if (result) setProposal(result)
    if (abort.current === controller) setPending(false)
  }

  const apply = () => {
    if (!proposal) return
    const n = proposal.changes.length
    if (run(proposal.ops, { undoLabel: `Applied ${n} change${plural(n)}` })) {
      setProposal(null)
      setText("")
    }
  }

  return { text, setText, pending, proposal, setProposal, submit, apply }
}
