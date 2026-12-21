import { exportSite, siteIssues } from "@workspace/core"
import type { Issue } from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  RiCheckboxCircleLine,
  RiDownload2Line,
  RiErrorWarningLine,
} from "@remixicon/react"
import { useEditor } from "@/lib/editor"
import { downloadText } from "@/lib/hooks"
import { hasText } from "@/lib/search-params"
import { exportFilename } from "@/components/editor/data-card-filename"
import { StatTiles } from "./review-stats"

export type IssueTarget =
  | { step: "panel"; panelId?: string }
  | { step: "breakers"; panelId?: string; switchId?: string }
  | { step: "rcd"; panelId?: string }
  | { step: "network"; cabinetId?: string }

const VISIBLE_ISSUES = 30

const breakerCodes = new Set<Issue["code"]>([
  "empty-breaker",
  "unlabelled-breaker",
  "missing-room",
])

function panelOf(issue: Issue) {
  return typeof issue.panelId === "string" ? { panelId: issue.panelId } : {}
}

function switchOf(issue: Issue) {
  return typeof issue.switchId === "string" ? { switchId: issue.switchId } : {}
}

function targetOf(issue: Issue): IssueTarget {
  if (hasText(issue.cabinetId)) {
    return { step: "network", cabinetId: issue.cabinetId ?? "" }
  }
  if (issue.code === "bad-rcd") return { step: "rcd", ...panelOf(issue) }
  if (breakerCodes.has(issue.code)) {
    return { step: "breakers", ...panelOf(issue), ...switchOf(issue) }
  }
  return { step: "panel", ...panelOf(issue) }
}

function IssueRow({
  issue,
  onFix,
}: {
  issue: Issue
  onFix: (target: IssueTarget) => void
}) {
  return (
    <li className="flex items-center gap-3 p-3 text-sm">
      <RiErrorWarningLine
        aria-hidden
        className={
          issue.level === "error"
            ? "size-4 shrink-0 text-destructive"
            : "size-4 shrink-0 text-muted-foreground"
        }
      />
      <span className="flex-1">{issue.message}</span>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          onFix(targetOf(issue))
        }}
      >
        Fix
      </Button>
    </li>
  )
}

function IssueList({
  issues,
  onFix,
}: {
  issues: Issue[]
  onFix: (target: IssueTarget) => void
}) {
  const errors = issues.filter((i) => i.level === "error")
  const warnings = issues.filter((i) => i.level === "warning")
  return (
    <section className="flex flex-col gap-2" aria-labelledby="gaps">
      <h2
        id="gaps"
        className="flex items-center gap-2 font-heading text-base font-medium"
      >
        Gaps to fill
        {errors.length > 0 && (
          <Badge variant="destructive">{errors.length} to fix</Badge>
        )}
        {warnings.length > 0 && (
          <Badge variant="secondary">{warnings.length} to check</Badge>
        )}
      </h2>
      <ul className="flex flex-col divide-y rounded-2xl border">
        {[...errors, ...warnings].slice(0, VISIBLE_ISSUES).map((issue, i) => (
          <IssueRow
            key={`${issue.code}-${issue.switchId ?? issue.port ?? i}`}
            issue={issue}
            onFix={onFix}
          />
        ))}
      </ul>
      {issues.length > VISIBLE_ISSUES && (
        <p className="text-xs text-muted-foreground">
          And {issues.length - VISIBLE_ISSUES} more.
        </p>
      )}
    </section>
  )
}

export function Review({ onFix }: { onFix: (target: IssueTarget) => void }) {
  const { site } = useEditor()
  const issues = siteIssues(site)
  return (
    <div className="flex flex-col gap-6">
      <StatTiles site={site} />
      {issues.length === 0 ? (
        <Alert>
          <RiCheckboxCircleLine />
          <AlertTitle>Everything is filled in</AlertTitle>
          <AlertDescription>
            Every breaker feeds something and every port has a room.
          </AlertDescription>
        </Alert>
      ) : (
        <IssueList issues={issues} onFix={onFix} />
      )}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => {
          downloadText(exportFilename(site.name), exportSite(site))
        }}
      >
        <RiDownload2Line data-icon="inline-start" />
        Download a backup
      </Button>
    </div>
  )
}
