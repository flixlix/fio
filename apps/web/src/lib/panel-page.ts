import { useLocation, useNavigate } from "@tanstack/react-router"
import { useCallback } from "react"

import { validateBox } from "@/lib/box-search"
import type { BoxSearch } from "@/lib/box-search"
import { useOnDrawingPage } from "@/lib/drawing-page"
import { keepOpenOnBack } from "@/lib/selection"
import { useSite } from "@/lib/site-context"

export type PanelSearch = BoxSearch & { view?: "list"; edit?: true }

export function validatePanel(search: Record<string, unknown>): PanelSearch {
  return {
    ...validateBox(search),
    ...(search["view"] === "list" ? { view: "list" } : {}),
    ...(search["edit"] === true ? { edit: true } : {}),
  }
}

export function usePanelMode() {
  const { canEdit } = useSite()
  const onPanel = useOnDrawingPage()
  const search = useLocation({
    select: (location) => validatePanel(location.search),
    structuralSharing: true,
  })
  const navigate = useNavigate()
  const change = useCallback(
    (next: (prev: PanelSearch) => PanelSearch) => {
      keepOpenOnBack()
      void navigate({
        to: ".",
        search: (prev) => next(prev),
        replace: true,
        resetScroll: false,
      })
    },
    [navigate]
  )
  const setList = useCallback(
    (list: boolean) => {
      change(({ view: _view, ...rest }) =>
        list ? { ...rest, view: "list" } : rest
      )
    },
    [change]
  )
  const setEditing = useCallback(
    (editing: boolean) => {
      change(({ edit: _edit, ...rest }) =>
        editing ? { ...rest, edit: true } : rest
      )
    },
    [change]
  )
  return {
    list: search.view === "list",
    editing: onPanel && canEdit && search.edit === true,
    setList,
    setEditing,
  }
}
