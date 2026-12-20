import { RiArrowUpLine, RiStopFill } from "@remixicon/react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@workspace/ui/components/input-group"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import type { KeyboardEvent } from "react"

import { AskThread } from "@/components/ask-thread"
import { background } from "@/lib/background"
import { useSite } from "@/lib/site-context"
import { useAsk } from "@/lib/use-ask"

type AskSearch = { q?: string }

export const Route = createFileRoute("/s/$siteId/ask")({
  validateSearch: (search: Record<string, unknown>): AskSearch => {
    const { q } = search
    return typeof q === "string" && q !== "" ? { q } : {}
  },
  component: AskPage,
})

function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (
    event.key !== "Enter" ||
    event.shiftKey ||
    event.nativeEvent.isComposing
  ) {
    return
  }
  event.preventDefault()
  event.currentTarget.form?.requestSubmit()
}

function Composer({
  busy,
  onAsk,
  onStop,
}: {
  busy: boolean
  onAsk: (question: string) => void
  onStop: () => void
}) {
  const [draft, setDraft] = useState("")
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onAsk(draft)
        setDraft("")
      }}
      className="flex flex-col gap-1.5 pt-2 pb-2"
    >
      <InputGroup className="rounded-3xl bg-muted">
        <InputGroupTextarea
          aria-label="Your question"
          placeholder="Ask anything about the panel…"
          rows={1}
          enterKeyHint="send"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
          }}
          onKeyDown={submitOnEnter}
          className="max-h-36 min-h-12 py-3 text-base"
        />
        <InputGroupAddon align="inline-end" className="self-end pb-1.5">
          {busy ? (
            <InputGroupButton
              variant="secondary"
              size="icon-sm"
              className="size-10 rounded-full"
              aria-label="Stop"
              onClick={onStop}
            >
              <RiStopFill />
            </InputGroupButton>
          ) : (
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              className="size-10 rounded-full"
              aria-label="Send"
              disabled={draft.trim() === ""}
            >
              <RiArrowUpLine />
            </InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
      <p className="text-center text-xs text-muted-foreground">
        Always check a circuit is dead with a voltage tester.
      </p>
    </form>
  )
}

function AskPage() {
  const { index } = useSite()
  const q = Route.useSearch().q ?? ""
  const navigate = useNavigate({ from: Route.fullPath })
  const { messages, busy, ask, stop } = useAsk(index)
  const handled = useRef("")
  const askNow = (question: string) => {
    background(ask(question))
  }
  const askFromLink = useEffectEvent((question: string) => {
    background(ask(question))
  })

  useEffect(() => {
    if (q === "" || handled.current === q) return
    handled.current = q
    background(navigate({ search: {}, replace: true }))
    askFromLink(q)
  }, [q, navigate])

  return (
    <div className="mx-auto flex h-[calc(100dvh-8.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] max-w-2xl flex-col px-4 pt-4 lg:h-[calc(100dvh-6.5rem)] lg:px-8 lg:pt-10">
      <AskThread messages={messages} onAsk={askNow} />
      <Composer busy={busy} onAsk={askNow} onStop={stop} />
    </div>
  )
}
