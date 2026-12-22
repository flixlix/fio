import { z } from "zod"

import type { IssueTarget } from "@/components/editor/review"
import type { SearchPatch } from "@/lib/search-params"

export const panelSearchShape = {
  panel: z.string().exactOptional(),
  cabinet: z.string().exactOptional(),
  switch: z.string().exactOptional(),
  port: z.number().int().exactOptional(),
}

export type PanelSearch = {
  panel?: string
  cabinet?: string
  switch?: string
  port?: number
}

export function issueSearch(target: IssueTarget): SearchPatch<PanelSearch> {
  return {
    panel: ("panelId" in target ? target.panelId : null) ?? null,
    cabinet: ("cabinetId" in target ? target.cabinetId : null) ?? null,
    switch: ("switchId" in target ? target.switchId : null) ?? null,
  }
}

export function panelProps(search: PanelSearch) {
  return typeof search.panel === "string" ? { panelId: search.panel } : {}
}

export function switchProps(search: PanelSearch) {
  return typeof search.switch === "string" ? { switchId: search.switch } : {}
}

export function portProps(search: PanelSearch) {
  return typeof search.port === "number" ? { port: search.port } : {}
}

export function cabinetProps(search: PanelSearch) {
  return typeof search.cabinet === "string" ? { cabinetId: search.cabinet } : {}
}
