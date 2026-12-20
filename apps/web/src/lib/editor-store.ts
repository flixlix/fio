import { applyOps, type Op, type Site } from "@workspace/core"

export interface EditorState {
  site: Site
  past: Site[]
  future: Site[]
  version: number
}

export interface DispatchOptions {
  merge?: string
}

const HISTORY_LIMIT = 200
const MERGE_WINDOW_MS = 1200

export interface EditorStore {
  getState: () => EditorState
  subscribe: (listener: () => void) => () => void
  dispatch: (ops: Op | Op[], options?: DispatchOptions) => Site
  replace: (site: Site) => void
  undo: () => boolean
  redo: () => boolean
}

export function createEditorStore(
  initial: Site,
  now: () => number = () => Date.now()
): EditorStore {
  let state: EditorState = { site: initial, past: [], future: [], version: 0 }
  let lastMerge: { key: string; at: number } | null = null
  const listeners = new Set<() => void>()
  const set = (next: EditorState) => {
    state = next
    listeners.forEach((l) => l())
  }
  const push = (site: Site, merge?: string) => {
    const t = now()
    const merging =
      merge !== undefined &&
      lastMerge?.key === merge &&
      t - lastMerge.at < MERGE_WINDOW_MS &&
      state.past.length > 0
    lastMerge = merge === undefined ? null : { key: merge, at: t }
    set({
      site,
      past: merging
        ? state.past
        : [...state.past, state.site].slice(-HISTORY_LIMIT),
      future: [],
      version: state.version + 1,
    })
  }
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispatch(ops, options = {}) {
      const list = Array.isArray(ops) ? ops : [ops]
      if (!list.length) return state.site
      const next = applyOps(state.site, list)
      push(next, options.merge)
      return next
    },
    replace(site) {
      push(site)
    },
    undo() {
      const prev = state.past[state.past.length - 1]
      if (!prev) return false
      lastMerge = null
      set({
        site: prev,
        past: state.past.slice(0, -1),
        future: [state.site, ...state.future],
        version: state.version + 1,
      })
      return true
    },
    redo() {
      const next = state.future[0]
      if (!next) return false
      lastMerge = null
      set({
        site: next,
        past: [...state.past, state.site],
        future: state.future.slice(1),
        version: state.version + 1,
      })
      return true
    },
  }
}
