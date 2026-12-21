import type { Op } from "./op-types"
import type { Panel, Site } from "./schema"

export type AiEditRequest = {
  site: Site
  text: string
  panelId?: string
  cabinetId?: string
  signal?: AbortSignal
}

export type AiEditProposal = {
  ops: Op[]
  changes: string[]
  notes: string[]
}

export type AiEditor = {
  propose: (request: AiEditRequest) => Promise<AiEditProposal>
}

export type ClauseContext = {
  site: Site
  clause: string
  out: AiEditProposal
  cabinetId: string | null
}

export type SwitchClauseContext = ClauseContext & { panel: Panel }
