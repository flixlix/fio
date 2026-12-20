import { z } from "zod"

import type { IssueTarget } from "@/components/editor/review"
import type { SearchPatch } from "@/lib/search-params"

export const panelSearchShape = {
  panel: z.string().exactOptional(),
  cabinet: z.string().exactOptional(),
  module: z.string().exactOptional(),
}

export type PanelSearch = {
  panel?: string
  cabinet?: string
  module?: string
}

export function issueSearch(target: IssueTarget): SearchPatch<PanelSearch> {
  return {
    panel: ("panelId" in target ? target.panelId : null) ?? null,
    cabinet: ("cabinetId" in target ? target.cabinetId : null) ?? null,
    module: ("moduleId" in target ? target.moduleId : null) ?? null,
  }
}

export function panelProps(search: PanelSearch) {
  return typeof search.panel === "string" ? { panelId: search.panel } : {}
}

export function moduleProps(search: PanelSearch) {
  return typeof search.module === "string" ? { moduleId: search.module } : {}
}

export function cabinetProps(search: PanelSearch) {
  return typeof search.cabinet === "string" ? { cabinetId: search.cabinet } : {}
}
