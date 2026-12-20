import * as React from "react"
import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Toaster } from "@workspace/ui/components/toast"
import { hasContent } from "@workspace/ui/lib/nodes"
import { cn } from "@workspace/ui/lib/utils"
import {
  RiArrowGoBackLine,
  RiArrowGoForwardLine,
  RiCheckLine,
  RiErrorWarningLine,
  RiLoader4Line,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import type { SaveState } from "@/lib/editor"
import { isEditableTarget, isMod } from "@/lib/hooks"

const saveLabels = {
  saved: { Icon: RiCheckLine, text: "Saved" },
  saving: { Icon: RiLoader4Line, text: "Saving" },
  error: { Icon: RiErrorWarningLine, text: "Not saved" },
} as const

function useUndoKeys(undo: () => void, redo: () => void) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isMod(e) || isEditableTarget(e.target)) return
      const key = e.key.toLowerCase()
      if (key === "z" && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault()
        redo()
      }
    }
    globalThis.addEventListener("keydown", onKey)
    return () => {
      globalThis.removeEventListener("keydown", onKey)
    }
  }, [undo, redo])
}

function HistoryButtons() {
  const { canUndo, canRedo, undo, redo } = useEditor()
  return (
    <div className="flex items-center">
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
        disabled={!canUndo}
        onClick={undo}
      >
        <RiArrowGoBackLine />
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z)"
        disabled={!canRedo}
        onClick={redo}
      >
        <RiArrowGoForwardLine />
      </Button>
    </div>
  )
}

export function EditorShell({
  nav,
  actions,
  footer,
  children,
}: {
  nav?: React.ReactNode
  actions?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  const { site, undo, redo, saveState } = useEditor()
  useUndoKeys(undo, redo)

  return (
    <Toaster>
      <div className="flex min-h-svh flex-col bg-background">
        <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
            <Link
              to="/"
              className="font-heading text-base font-semibold tracking-tight"
            >
              fio
            </Link>
            <span aria-hidden className="text-muted-foreground">
              /
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {site.name}
            </span>
            <SaveIndicator state={saveState} />
            <HistoryButtons />
            {actions}
          </div>
          {hasContent(nav) && (
            <div className="mx-auto max-w-6xl px-4 pb-2">{nav}</div>
          )}
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-5 pb-28">
          {children}
        </main>
        {hasContent(footer) && (
          <footer className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
              {footer}
            </div>
          </footer>
        )}
      </div>
    </Toaster>
  )
}

function SaveIndicator({ state }: { state: SaveState }) {
  const { Icon, text } = saveLabels[state]
  return (
    <output
      className={cn(
        "flex items-center gap-1 text-xs text-muted-foreground",
        state === "error" && "text-destructive"
      )}
    >
      <Icon
        aria-hidden
        className={cn("size-3.5", state === "saving" && "animate-spin")}
      />
      <span className="hidden sm:inline">{text}</span>
      <span className="sr-only sm:hidden">{text}</span>
    </output>
  )
}

export function PageHeading({
  title,
  description,
}: {
  title: string
  description?: React.ReactNode
}) {
  return (
    <div className="mb-5 flex flex-col gap-1">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h1>
      {hasContent(description) && (
        <p className="max-w-prose text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  )
}
