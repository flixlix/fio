import * as React from "react"
import type { AiEditProposal } from "@workspace/core"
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

const mentionsTarget = /\b(?:[A-Z]{1,4}\d{1,3}|ports?\s*\d+)\b/i

export function DescribeBox({
  scopeCode,
  panelId,
  cabinetId,
  label = "Describe it in your own words",
  placeholder,
  description,
  id = "describe",
}: {
  scopeCode?: string
  panelId?: string
  cabinetId?: string
  label?: string
  placeholder: string
  description?: string
  id?: string
}) {
  const { site, run } = useEditor()
  const [text, setText] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [proposal, setProposal] = React.useState<AiEditProposal | null>(null)
  const abort = React.useRef<AbortController | null>(null)

  React.useEffect(() => () => abort.current?.abort(), [])
  React.useEffect(() => {
    setProposal(null)
    setText("")
  }, [scopeCode])

  const submit = async () => {
    const value = text.trim()
    if (!value || pending) return
    const prompt =
      scopeCode && !mentionsTarget.test(value)
        ? `${scopeCode} is ${value}`
        : value
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setPending(true)
    setProposal(null)
    try {
      const result = await getAiEditor().propose({
        site,
        text: prompt,
        panelId,
        cabinetId,
        signal: controller.signal,
      })
      setProposal(result)
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setProposal({
          ops: [],
          changes: [],
          notes: ["Something went wrong. Try again."],
        })
    } finally {
      if (abort.current === controller) setPending(false)
    }
  }

  const apply = () => {
    if (!proposal) return
    const n = proposal.changes.length
    if (
      run(proposal.ops, {
        undoLabel: `Applied ${n} change${n === 1 ? "" : "s"}`,
      })
    ) {
      setProposal(null)
      setText("")
    }
  }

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
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                void submit()
              }
            }}
          />
          <InputGroupAddon align="block-end" className="justify-end">
            <InputGroupButton
              variant="default"
              size="sm"
              disabled={!text.trim() || pending}
              onClick={() => void submit()}
            >
              {pending ? (
                <RiLoader4Line
                  className="animate-spin"
                  data-icon="inline-start"
                />
              ) : (
                <RiSparkling2Line data-icon="inline-start" />
              )}
              {pending ? "Reading…" : "Suggest changes"}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        {description && <FieldDescription>{description}</FieldDescription>}
      </Field>

      {proposal && (
        <Alert aria-live="polite">
          <AlertTitle>
            {proposal.changes.length
              ? `${proposal.changes.length} change${proposal.changes.length === 1 ? "" : "s"} to check`
              : "No changes found"}
          </AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            {proposal.changes.length > 0 && (
              <ul className="flex flex-col gap-1">
                {proposal.changes.map((c) => (
                  <li
                    key={c}
                    className="flex items-start gap-2 text-foreground"
                  >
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
              {proposal.ops.length > 0 && (
                <Button size="sm" onClick={apply}>
                  Apply
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setProposal(null)}
              >
                {proposal.ops.length ? "Discard" : "Close"}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
