import * as React from "react"
import { dropSwitch, fillPanel, newPanel, reshapeSwitch } from "@workspace/core"
import type { Panel, SwitchChange } from "@workspace/core"

export type SetupStep = "size" | "fix"

const letter = "A"

type Draft = {
  name: string
  step: SetupStep
  panelName: string
  panel: Panel
  selectedId: string | null
}

const unnamedPanel = `Panel ${letter}`

function drawn(name: string, rowCount: number, slotsPerRow: number) {
  return fillPanel({ ...newPanel(name), rowCount, slotsPerRow }, letter)
}

const defaultRows = 3
const defaultSlots = 12

const initial: Draft = {
  name: "",
  step: "size",
  panelName: "",
  panel: drawn(unnamedPanel, defaultRows, defaultSlots),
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
        panel: drawn(
          d.panel.name,
          size.rowCount ?? d.panel.rowCount,
          size.slotsPerRow ?? d.panel.slotsPerRow
        ),
      }))
    },
    []
  )

  const reshape = React.useCallback(
    (change: SwitchChange, options: { animate: boolean }) => {
      const update = () => {
        setDraft((d) => ({
          ...d,
          panel: reshapeSwitch(d.panel, change, letter),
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
      panel: dropSwitch(d.panel, id, letter),
    }))
  }, [])

  const setName = React.useCallback((name: string) => {
    setDraft((d) => ({ ...d, name }))
  }, [])

  const setPanelName = React.useCallback((panelName: string) => {
    setDraft((d) => ({
      ...d,
      panelName,
      panel: { ...d.panel, name: panelName.trim() || unnamedPanel },
    }))
  }, [])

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
    setPanelName,
    setStep,
    select,
  }
}

export type SetupDraft = ReturnType<typeof useSetupDraft>
