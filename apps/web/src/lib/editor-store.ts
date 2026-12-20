import { applyOps } from "@workspace/core"
import type { Op, Site } from "@workspace/core"

export type EditorState = {
  site: Site
  past: Site[]
  future: Site[]
  version: number
}

export type DispatchOptions = {
  merge?: string
}

const HISTORY_LIMIT = 200
const MERGE_WINDOW_MS = 1200

export type EditorStore = {
  getState: () => EditorState
  subscribe: (listener: () => void) => () => void
  dispatch: (ops: Op | Op[], options?: DispatchOptions) => Site
  replace: (site: Site) => void
  adopt: (site: Site) => void
  undo: () => boolean
  redo: () => boolean
}

type MergeMark = { key: string; at: number }

function continues(last: MergeMark | null, key: string | null, at: number) {
  return key !== null && last?.key === key && at - last.at < MERGE_WINDOW_MS
}

function pushed(state: EditorState, site: Site, merging: boolean) {
  return {
    site,
    past: merging
      ? state.past
      : [...state.past, state.site].slice(-HISTORY_LIMIT),
    future: [],
    version: state.version + 1,
  }
}

function undone(state: EditorState): EditorState | null {
  const prev = state.past.at(-1)
  if (!prev) return null
  return {
    site: prev,
    past: state.past.slice(0, -1),
    future: [state.site, ...state.future],
    version: state.version + 1,
  }
}

function redone(state: EditorState): EditorState | null {
  const [next] = state.future
  if (!next) return null
  return {
    site: next,
    past: [...state.past, state.site],
    future: state.future.slice(1),
    version: state.version + 1,
  }
}

function toList(ops: Op | Op[]) {
  return Array.isArray(ops) ? ops : [ops]
}

export function createEditorStore(
  initial: Site,
  now: () => number = () => Date.now()
): EditorStore {
  let state: EditorState = { site: initial, past: [], future: [], version: 0 }
  let lastMerge: MergeMark | null = null
  const listeners = new Set<() => void>()
  const set = (next: EditorState | null) => {
    if (next === null) return false
    state = next
    for (const listener of listeners) listener()
    return true
  }
  const push = (site: Site, merge: string | null) => {
    const at = now()
    const merging = state.past.length > 0 && continues(lastMerge, merge, at)
    lastMerge = merge === null ? null : { key: merge, at }
    set(pushed(state, site, merging))
  }
  const travel = (next: EditorState | null) => {
    lastMerge = null
    return set(next)
  }
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispatch(ops, options = {}) {
      const list = toList(ops)
      if (list.length === 0) return state.site
      const next = applyOps(state.site, list)
      push(next, options.merge ?? null)
      return next
    },
    replace(site) {
      push(site, null)
    },
    adopt(site) {
      lastMerge = null
      set({ ...state, site, version: state.version + 1 })
    },
    undo: () => travel(undone(state)),
    redo: () => travel(redone(state)),
  }
}
