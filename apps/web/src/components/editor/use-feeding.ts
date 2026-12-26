import * as React from "react"
import { fedInWords, feedLinks, feedOps } from "@workspace/core"
import type { Switch } from "@workspace/core"

import { useEditor } from "@/lib/editor"

export type PickMode = "by" | "feeds"

export type Feeding = {
  mode: PickMode | null
  setMode: (mode: PickMode | null) => void
  feed: (feederId: string | null, switchIds: readonly string[]) => void
  pick: (switchIds: readonly string[]) => void
  feedsAlready: (switchId: string) => boolean
}

export function useSwitches(): Switch[] {
  const { site } = useEditor()
  return React.useMemo(() => site.panels.flatMap((p) => p.switches), [site])
}

function useEscape(active: boolean, onEscape: () => void) {
  const escape = React.useEffectEvent(onEscape)
  React.useEffect(() => {
    const controller = new AbortController()
    if (active) {
      globalThis.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "Escape") escape()
        },
        { signal: controller.signal }
      )
    }
    return () => {
      controller.abort()
    }
  }, [active])
}

export function useFeeding(sw: Switch | null): Feeding {
  const { site, run } = useEditor()
  const switches = useSwitches()
  const [mode, setMode] = React.useState<PickMode | null>(null)
  const links = feedLinks(site)

  useEscape(mode !== null, () => {
    setMode(null)
  })

  const feed: Feeding["feed"] = (feederId, switchIds) => {
    const fed = switches.filter(
      (other) =>
        switchIds.includes(other.id) &&
        other.id !== feederId &&
        other.rcdId !== feederId
    )
    const feeder = switches.find((other) => other.id === feederId) ?? null
    run(feedOps(site, feederId, switchIds), {
      undoLabel: fedInWords(feeder, fed),
    })
  }

  const feedsAlready = (switchId: string) =>
    sw !== null && links.get(switchId) === sw.id

  const pick: Feeding["pick"] = (switchIds) => {
    const others = switchIds.filter((id) => id !== sw?.id)
    const [first] = others
    if (!sw || typeof first !== "string") return
    if (mode === "by") {
      feed(first, [sw.id])
      setMode(null)
    } else if (feedsAlready(first)) {
      feed(
        sw.rcdId,
        others.filter((id) => feedsAlready(id))
      )
    } else {
      feed(sw.id, others)
    }
  }

  return { mode, setMode, feed, pick, feedsAlready }
}
