import { useEffect, useRef, useState } from "react"

import { createMockAssistant } from "@workspace/core"
import type { AskMessage, SiteIndex } from "@workspace/core"

import { track } from "@/lib/analytics"

const assistant = createMockAssistant()

const ids = { next: 0 }

function updateText(id: string, update: (text: string) => string) {
  return (prev: AskMessage[]) =>
    prev.map((m) => (m.id === id ? { ...m, text: update(m.text) } : m))
}

function newId() {
  ids.next += 1
  return `m${ids.next}`
}

export function useAsk(index: SiteIndex) {
  const [messages, setMessages] = useState<AskMessage[]>([])
  const [busy, setBusy] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const pendingAbort = useRef<ReturnType<typeof globalThis.setTimeout> | null>(
    null
  )

  useEffect(() => {
    if (pendingAbort.current !== null) {
      globalThis.clearTimeout(pendingAbort.current)
    }
    return () => {
      pendingAbort.current = globalThis.setTimeout(() => {
        controller.current?.abort()
      }, 0)
    }
  }, [])

  const ask = async (question: string) => {
    const text = question.trim()
    if (text === "" || busy) return
    const current = new AbortController()
    controller.current = current
    const answerId = newId()
    const history = messages
    setMessages((prev) => [
      ...prev,
      { id: newId(), role: "user", text },
      { id: answerId, role: "assistant", text: "" },
    ])
    setBusy(true)
    track("Asked", {})
    try {
      for await (const chunk of assistant.ask({
        question: text,
        history,
        site: index.site,
        signal: current.signal,
      })) {
        setMessages(updateText(answerId, (said) => said + chunk))
      }
    } catch {
      setMessages(
        updateText(answerId, (said) => (said === "" ? "Stopped." : said))
      )
    } finally {
      setBusy(false)
      controller.current = null
    }
  }

  const stop = () => {
    controller.current?.abort()
  }

  return { messages, busy, ask, stop }
}
