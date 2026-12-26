import * as React from "react"
import type { HistoryEntry } from "@workspace/client"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { toast } from "@workspace/ui/components/toast"

import { GoBackDialog } from "@/components/history/go-back-dialog"
import { HistoryRow } from "@/components/history/history-row"
import { ListSection } from "@/components/list-section"
import { authClient } from "@/lib/auth-client"
import { useEditor } from "@/lib/editor"
import { byDay, useHistory } from "@/lib/history"

function OlderButton({ onLoad }: { onLoad: () => Promise<void> }) {
  const [pending, setPending] = React.useState(false)
  const load = async () => {
    setPending(true)
    try {
      await onLoad()
    } catch {
      toast.error("Couldn't load older changes.")
    } finally {
      setPending(false)
    }
  }
  return (
    <Button
      variant="outline"
      className="self-center"
      disabled={pending}
      onClick={() => {
        void load()
      }}
    >
      {pending ? "Loading…" : "Show older changes"}
    </Button>
  )
}

function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">
        Couldn&apos;t load the history. Check your connection.
      </p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

function Days({
  siteId,
  entries,
}: {
  siteId: string
  entries: HistoryEntry[]
}) {
  const { data } = authClient.useSession()
  const { saveState } = useEditor()
  const [target, setTarget] = React.useState<HistoryEntry | null>(null)
  const newest = entries[0]?.version
  return (
    <>
      {byDay(entries).map(({ day, entries: list }) => (
        <ListSection key={day} title={day}>
          {list.map((entry) => (
            <HistoryRow
              key={entry.version}
              entry={entry}
              userId={data?.user.id ?? ""}
              current={entry.version === newest}
              disabled={saveState !== "saved"}
              onGoBack={() => {
                setTarget(entry)
              }}
            />
          ))}
        </ListSection>
      ))}
      {target && (
        <GoBackDialog
          siteId={siteId}
          entry={target}
          onClose={() => {
            setTarget(null)
          }}
        />
      )}
    </>
  )
}

export function HistoryList({ siteId }: { siteId: string }) {
  const [attempt, setAttempt] = React.useState(0)
  return (
    <LoadedHistory
      key={attempt}
      siteId={siteId}
      onRetry={() => {
        setAttempt(attempt + 1)
      }}
    />
  )
}

function LoadedHistory({
  siteId,
  onRetry,
}: {
  siteId: string
  onRetry: () => void
}) {
  const { state, loadOlder } = useHistory(siteId)
  if (state.status === "loading") {
    return <Skeleton className="h-64 w-full rounded-3xl" />
  }
  if (state.status === "failed") {
    return <Failed onRetry={onRetry} />
  }
  if (state.entries.length === 0) {
    return (
      <p className="text-muted-foreground">
        Nothing here yet. Your next change shows up on this page.
      </p>
    )
  }
  return (
    <>
      <Days siteId={siteId} entries={state.entries} />
      {state.next !== null && (
        <OlderButton
          onLoad={async () => {
            await loadOlder(state)
          }}
        />
      )}
    </>
  )
}
