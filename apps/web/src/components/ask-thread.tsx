import { Bubble, BubbleContent } from "@workspace/ui/components/bubble"
import { Button } from "@workspace/ui/components/button"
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

import { AskAnswer } from "@/components/ask-answer"
import type { AskMessage } from "@workspace/core"
import { useSite } from "@/lib/site-context"

const SUGGESTIONS = [
  "Which breaker do I switch off for the bathroom mirror light?",
  "What loses power if an RCD trips?",
  "I want to mount a TV in the living room. What should I switch off?",
  "Which network ports power their device over PoE?",
]

function Suggestions({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {SUGGESTIONS.map((s) => (
        <li key={s}>
          <Button
            variant="outline"
            size="lg"
            className="h-auto min-h-12 w-full justify-start rounded-2xl py-3 text-left whitespace-normal"
            onClick={() => {
              onAsk(s)
            }}
          >
            {s}
          </Button>
        </li>
      ))}
    </ul>
  )
}

function MessageText({ message }: { message: AskMessage }) {
  const { index } = useSite()
  if (message.role === "user") return message.text
  if (message.text !== "") {
    return <AskAnswer text={message.text} index={index} />
  }
  return (
    <span className="flex items-center gap-2 text-muted-foreground">
      <Spinner />
      Looking at the panel…
    </span>
  )
}

function ThreadMessage({ message }: { message: AskMessage }) {
  const mine = message.role === "user"
  return (
    <Message align={mine ? "end" : "start"}>
      <MessageContent>
        <Bubble
          variant={mine ? "default" : "secondary"}
          align={mine ? "end" : "start"}
          className="max-w-[90%]"
        >
          <BubbleContent className="text-base">
            <MessageText message={message} />
          </BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  )
}

export function AskThread({
  messages,
  onAsk,
}: {
  messages: AskMessage[]
  onAsk: (question: string) => void
}) {
  return (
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
                  Answers come only from this panel and cabinet&apos;s data.
                </p>
              </div>
            </MessageScrollerItem>
            {messages.length === 0 && (
              <MessageScrollerItem messageId="suggestions">
                <Suggestions onAsk={onAsk} />
              </MessageScrollerItem>
            )}
            {messages.map((m) => (
              <MessageScrollerItem
                key={m.id}
                messageId={m.id}
                scrollAnchor={m.role === "user"}
              >
                <ThreadMessage message={m} />
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
