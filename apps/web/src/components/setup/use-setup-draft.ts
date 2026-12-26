import * as React from "react"
import { dropSwitch, fillPanel, newPanel, reshapeSwitch } from "@workspace/core"
import type { Panel, SwitchChange } from "@workspace/core"

export type SetupStep = "size" | "fix"

const firstLetter = "A"

type Draft = {
  name: string
  step: SetupStep
  panelName: string
  letter: string
  panel: Panel
  selectedId: string | null
}

type Size = { rowCount: number; slotsPerRow: number }

function panelTitle(panelName: string, letter: string) {
  return panelName.trim() || `Panel ${letter}`
}

function drawn(letter: string, panelName: string, size: Size) {
  const name = panelTitle(panelName, letter)
  return fillPanel({ ...newPanel(name), ...size }, letter)
}

const defaultRows = 3
const defaultSlots = 12

const initial: Draft = {
  name: "",
  step: "size",
  panelName: "",
  letter: firstLetter,
  panel: drawn(firstLetter, "", {
    rowCount: defaultRows,
    slotsPerRow: defaultSlots,
  }),
  selectedId: null,
}

function prefersStill() {
  return (
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("startViewTransition" in document)
  )
}

function useViewTransition() {
  const pending = React.useRef<(() => void) | null>(null)
  React.useLayoutEffect(() => {
    pending.current?.()
    pending.current = null
  })
  return React.useCallback((update: () => void) => {
    if (prefersStill()) {
      update()
      return
    }
    document.startViewTransition(async () => {
      const { promise, resolve } = Promise.withResolvers<boolean>()
      pending.current = () => {
        resolve(true)
      }
      update()
      await promise
    })
  }, [])
}

export function useSetupDraft() {
  const [draft, setDraft] = React.useState(initial)
  const animated = useViewTransition()

  const resize = React.useCallback(
    (size: { rowCount?: number; slotsPerRow?: number }) => {
      setDraft((d) => ({
        ...d,
        selectedId: null,
        panel: drawn(d.letter, d.panelName, {
          rowCount: size.rowCount ?? d.panel.rowCount,
          slotsPerRow: size.slotsPerRow ?? d.panel.slotsPerRow,
        }),
      }))
    },
    []
  )

  const reshape = React.useCallback(
    (change: SwitchChange, options: { animate: boolean }) => {
      const update = () => {
        setDraft((d) => ({
          ...d,
          panel: reshapeSwitch(d.panel, change, d.letter),
        }))
      }
      if (options.animate) animated(update)
      else update()
    },
    [animated]
  )

  const drop = React.useCallback((id: string) => {
    setDraft((d) => ({
      ...d,
      selectedId: null,
      panel: dropSwitch(d.panel, id, d.letter),
    }))
  }, [])

  const setName = React.useCallback((name: string) => {
    setDraft((d) => ({ ...d, name }))
  }, [])

  const describePanel = React.useCallback(
    (change: { panelName?: string; letter?: string }) => {
      setDraft((d) => {
        const panelName = change.panelName ?? d.panelName
        const letter = change.letter ?? d.letter
        const name = panelTitle(panelName, letter)
        const switches = d.panel.switches.map((sw, i) => ({
          ...sw,
          code: `${letter}${i + 1}`,
        }))
        const panel = { ...d.panel, name, switches }
        return { ...d, panelName, letter, panel }
      })
    },
    []
  )

  const setStep = React.useCallback((step: SetupStep) => {
    setDraft((d) => ({ ...d, step, selectedId: null }))
  }, [])

  const select = React.useCallback((selectedId: string | null) => {
    setDraft((d) => ({ ...d, selectedId }))
  }, [])

  return {
    draft,
    resize,
    reshape,
    drop,
    setName,
    describePanel,
    setStep,
    select,
  }
}

export type SetupDraft = ReturnType<typeof useSetupDraft>
