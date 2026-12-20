import { RiArrowUpLine, RiStopFill } from "@remixicon/react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { Bubble, BubbleContent } from "@workspace/ui/components/bubble"
import { Button } from "@workspace/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@workspace/ui/components/input-group"
import { Message, MessageContent } from "@workspace/ui/components/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@workspace/ui/components/message-scroller"
import { Spinner } from "@workspace/ui/components/spinner"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"

import { CodeBadge, itemCode, itemTone } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { assistant } from "@/data/assistant"
import type { ChatMessage } from "@/data/assistant"
import { resolveItem } from "@/data/site-index"
import type { SiteIndex } from "@/data/site-index"
import { useSite } from "@/lib/site-context"

type AskSearch = { q?: string }

export const Route = createFileRoute("/s/$siteId/ask")({
  validateSearch: (s: Record<string, unknown>): AskSearch => ({
    q: typeof s.q === "string" && s.q ? s.q : undefined,
  }),
  component: AskPage,
})

const SUGGESTIONS = [
  "Which breaker do I switch off for the bathroom mirror light?",
  "What loses power if an RCD trips?",
  "I want to mount a TV in the living room. What should I switch off?",
  "Which network ports power their device over PoE?",
]

let nextId = 0
const newId = () => `m${++nextId}`

function AskPage() {
  const { index } = useSite()
  const { q } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const abort = useRef<AbortController | null>(null)

  const ask = async (question: string) => {
    const text = question.trim()
    if (!text || busy) return
    const controller = new AbortController()
    abort.current = controller
    const history = messages
    const answerId = newId()
    setMessages((prev) => [
      ...prev,
      { id: newId(), role: "user", text },
      { id: answerId, role: "assistant", text: "" },
    ])
    setBusy(true)
    try {
      for await (const chunk of assistant.ask({
        question: text,
        history,
        site: index.site,
        signal: controller.signal,
      })) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === answerId ? { ...m, text: m.text + chunk } : m
          )
        )
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === answerId && !m.text ? { ...m, text: "Stopped." } : m
        )
      )
    } finally {
      setBusy(false)
      abort.current = null
    }
  }

  const askFromLink = useEffectEvent((question: string) => {
    void ask(question)
  })
  const handled = useRef<string | null>(null)
  const pendingAbort = useRef(0)

  useEffect(() => {
    if (!q || handled.current === q) return
    handled.current = q
    void navigate({ search: {}, replace: true })
    askFromLink(q)
  }, [q, navigate])

  useEffect(() => {
    window.clearTimeout(pendingAbort.current)
    return () => {
      pendingAbort.current = window.setTimeout(() => abort.current?.abort())
    }
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = draft
    setDraft("")
    void ask(text)
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-8.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] max-w-2xl flex-col px-4 pt-4 lg:h-[calc(100dvh-6.5rem)] lg:px-8 lg:pt-10">
      <MessageScrollerProvider autoScroll>
        <MessageScroller className="flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent className="gap-5 pb-4">
              <MessageScrollerItem messageId="intro">
                <div className="flex flex-col gap-1">
                  <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
                    Ask about your wiring
                  </h1>
                  <p className="text-muted-foreground">
                    Answers come only from this panel and cabinet's data.
                  </p>
                </div>
              </MessageScrollerItem>
              {messages.length === 0 && (
                <MessageScrollerItem messageId="suggestions">
                  <ul className="flex flex-col gap-2">
                    {SUGGESTIONS.map((s) => (
                      <li key={s}>
                        <Button
                          variant="outline"
                          size="lg"
                          className="h-auto min-h-12 w-full justify-start rounded-2xl py-3 text-left whitespace-normal"
                          onClick={() => void ask(s)}
                        >
                          {s}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </MessageScrollerItem>
              )}
              {messages.map((m) => (
                <MessageScrollerItem
                  key={m.id}
                  messageId={m.id}
                  scrollAnchor={m.role === "user"}
                >
                  <Message align={m.role === "user" ? "end" : "start"}>
                    <MessageContent>
                      <Bubble
                        variant={m.role === "user" ? "default" : "secondary"}
                        align={m.role === "user" ? "end" : "start"}
                        className="max-w-[90%]"
                      >
                        <BubbleContent className="text-base">
                          {m.role === "user" ? (
                            m.text
                          ) : m.text ? (
                            <Answer text={m.text} index={index} />
                          ) : (
                            <span className="flex items-center gap-2 text-muted-foreground">
                              <Spinner />
                              Looking at the panel…
                            </span>
                          )}
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>

      <form onSubmit={submit} className="flex flex-col gap-1.5 pt-2 pb-2">
        <InputGroup className="rounded-3xl bg-muted">
          <InputGroupTextarea
            aria-label="Your question"
            placeholder="Ask anything about the panel…"
            rows={1}
            enterKeyHint="send"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
            className="max-h-36 min-h-12 py-3 text-base"
          />
          <InputGroupAddon align="inline-end" className="self-end pb-1.5">
            {busy ? (
              <InputGroupButton
                variant="secondary"
                size="icon-sm"
                className="size-10 rounded-full"
                aria-label="Stop"
                onClick={() => abort.current?.abort()}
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
                disabled={!draft.trim()}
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
    </div>
  )
}

function Answer({ text, index }: { text: string; index: SiteIndex }) {
  const blocks: ReactNode[] = []
  let bullets: string[] = []
  const flush = () => {
    if (!bullets.length) return
    blocks.push(
      <ul
        key={`ul-${blocks.length}`}
        className="flex list-disc flex-col gap-1 pl-5"
      >
        {bullets.map((b, i) => (
          <li key={i}>
            <Inline text={b} index={index} />
          </li>
        ))}
      </ul>
    )
    bullets = []
  }
  for (const line of text.split("\n")) {
    const bullet = /^\s*[-•]\s+(.*)$/.exec(line)
    if (bullet) {
      bullets.push(bullet[1] ?? "")
      continue
    }
    flush()
    if (line.trim()) {
      blocks.push(
        <p key={`p-${blocks.length}`}>
          <Inline text={line} index={index} />
        </p>
      )
    }
  }
  flush()
  return <div className="flex flex-col gap-2">{blocks}</div>
}

function Inline({ text, index }: { text: string; index: SiteIndex }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\b[A-Z]{1,4}\d+\b)/g)
  return parts.map((part, i) => {
    const bold = /^\*\*(.+)\*\*$/.exec(part)
    const inner = bold?.[1] ?? part
    const item = /^[A-Z]{1,4}\d+$/.test(inner)
      ? resolveItem(index, inner)
      : null
    if (item) {
      return (
        <ItemLink
          key={i}
          itemKey={item.key}
          className="mx-0.5 inline-flex align-middle"
        >
          <CodeBadge code={itemCode(item)} tone={itemTone(item)} size="sm" />
        </ItemLink>
      )
    }
    return bold ? <strong key={i}>{inner}</strong> : part
  })
}
