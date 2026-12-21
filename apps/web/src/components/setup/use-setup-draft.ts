import * as React from "react"
import {
  dropSwitch,
  fillPanel,
  newPanel,
  reshapeSwitch,
  setPreset,
} from "@workspace/core"
import type { FillPresets, Panel, Preset, SwitchChange } from "@workspace/core"

export type SetupStep = "size" | "fix"

const letter = "A"

type Draft = {
  name: string
  step: SetupStep
  presets: FillPresets
  panel: Panel
  selectedId: string | null
}

function drawn(rowCount: number, slotsPerRow: number, presets: FillPresets) {
  const panel = { ...newPanel("Main panel"), rowCount, slotsPerRow }
  return fillPanel(panel, letter, presets)
}

const defaultRows = 3
const defaultSlots = 12

const initial: Draft = {
  name: "",
  step: "size",
  presets: { main: false, rcdEachRow: false },
  panel: drawn(defaultRows, defaultSlots, { main: false, rcdEachRow: false }),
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
          size.rowCount ?? d.panel.rowCount,
          size.slotsPerRow ?? d.panel.slotsPerRow,
          d.presets
        ),
      }))
    },
    []
  )

  const togglePreset = React.useCallback(
    (preset: Preset, on: boolean) => {
      animated(() => {
        setDraft((d) => ({
          ...d,
          presets: { ...d.presets, [preset]: on },
          panel: setPreset(d.panel, { preset, on }, letter),
        }))
      })
    },
    [animated]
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

  const setStep = React.useCallback((step: SetupStep) => {
    setDraft((d) => ({ ...d, step, selectedId: null }))
  }, [])

  const select = React.useCallback((selectedId: string | null) => {
    setDraft((d) => ({ ...d, selectedId }))
  }, [])

  return {
    draft,
    resize,
    togglePreset,
    reshape,
    drop,
    setName,
    setStep,
    select,
  }
}

export type SetupDraft = ReturnType<typeof useSetupDraft>
