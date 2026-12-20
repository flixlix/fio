import * as React from "react"
import type { AiEditProposal, Site } from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@workspace/ui/components/input-group"
import { RiCheckLine, RiLoader4Line, RiSparkling2Line } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { getAiEditor } from "@/lib/repository"
import { hasText } from "@/lib/search-params"

const mentionsTarget = /\b(?:[A-Z]{1,4}\d{1,3}|ports?\s*\d+)\b/iu

type Scope = {
  scopeCode?: string
  panelId?: string
  cabinetId?: string
}

const failed: AiEditProposal = {
  ops: [],
  changes: [],
  notes: ["Something went wrong. Try again."],
}

function plural(n: number) {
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

function useProposal(scope: Scope) {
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

function ProposalAlert({
  proposal,
  onApply,
  onDismiss,
}: {
  proposal: AiEditProposal
  onApply: () => void
  onDismiss: () => void
}) {
  const count = proposal.changes.length
  const hasOps = proposal.ops.length > 0
  return (
    <Alert aria-live="polite">
      <AlertTitle>
        {count > 0
          ? `${count} change${plural(count)} to check`
          : "No changes found"}
      </AlertTitle>
      <AlertDescription className="flex flex-col gap-3">
        {count > 0 && (
          <ul className="flex flex-col gap-1">
            {proposal.changes.map((c) => (
              <li key={c} className="flex items-start gap-2 text-foreground">
                <RiCheckLine
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden
                />
                {c}
              </li>
            ))}
          </ul>
        )}
        {proposal.notes.map((n) => (
          <p key={n}>{n}</p>
        ))}
        <div className="flex gap-2">
          {hasOps && (
            <Button size="sm" onClick={onApply}>
              Apply
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onDismiss}>
            {hasOps ? "Discard" : "Close"}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  )
}

function SuggestButton({
  pending,
  disabled,
  onClick,
}: {
  pending: boolean
  disabled: boolean
  onClick: () => void
}) {
  return (
    <InputGroupButton
      variant="default"
      size="sm"
      disabled={disabled}
      onClick={onClick}
    >
      {pending ? (
        <RiLoader4Line className="animate-spin" data-icon="inline-start" />
      ) : (
        <RiSparkling2Line data-icon="inline-start" />
      )}
      {pending ? "Reading…" : "Suggest changes"}
    </InputGroupButton>
  )
}

export function DescribeBox({
  label = "Describe it in your own words",
  placeholder,
  description = "",
  id = "describe",
  ...scope
}: Scope & {
  label?: string
  placeholder: string
  description?: string
  id?: string
}) {
  const { text, setText, pending, proposal, setProposal, submit, apply } =
    useProposal(scope)

  return (
    <div className="flex flex-col gap-3">
      <Field>
        <FieldLabel htmlFor={id}>
          <RiSparkling2Line className="text-primary" aria-hidden />
          {label}
        </FieldLabel>
        <InputGroup>
          <InputGroupTextarea
            id={id}
            rows={2}
            value={text}
            placeholder={placeholder}
            className="min-h-16"
            onChange={(e) => {
              setText(e.target.value)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                void submit()
              }
            }}
          />
          <InputGroupAddon align="block-end" className="justify-end">
            <SuggestButton
              pending={pending}
              disabled={text.trim() === "" || pending}
              onClick={() => {
                void submit()
              }}
            />
          </InputGroupAddon>
        </InputGroup>
        {description !== "" && (
          <FieldDescription>{description}</FieldDescription>
        )}
      </Field>

      {proposal && (
        <ProposalAlert
          proposal={proposal}
          onApply={apply}
          onDismiss={() => {
            setProposal(null)
          }}
        />
      )}
    </div>
  )
}
