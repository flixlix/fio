import * as React from "react"
import { dropSwitch, fillPanel, newPanel, reshapeSwitch } from "@workspace/core"
import type { FillPresets, Panel, SwitchChange } from "@workspace/core"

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

export function useSetupDraft() {
  const [draft, setDraft] = React.useState(initial)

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

  const setPresets = React.useCallback((patch: Partial<FillPresets>) => {
    setDraft((d) => {
      const presets = { ...d.presets, ...patch }
      return {
        ...d,
        presets,
        selectedId: null,
        panel: drawn(d.panel.rowCount, d.panel.slotsPerRow, presets),
      }
    })
  }, [])

  const reshape = React.useCallback((change: SwitchChange) => {
    setDraft((d) => ({ ...d, panel: reshapeSwitch(d.panel, change, letter) }))
  }, [])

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

  return { draft, resize, setPresets, reshape, drop, setName, setStep, select }
}

export type SetupDraft = ReturnType<typeof useSetupDraft>
