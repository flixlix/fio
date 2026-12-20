import { exportSite, siteIssues, siteStats, type Issue } from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  RiCheckboxCircleLine,
  RiDownload2Line,
  RiErrorWarningLine,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { downloadText } from "@/lib/hooks"
import { exportFilename } from "./data-card"

export type IssueTarget =
  | { step: "panel"; panelId?: string }
  | { step: "circuits"; panelId?: string; moduleId?: string }
  | { step: "rcd"; panelId?: string }
  | { step: "network"; cabinetId?: string }

function targetOf(issue: Issue): IssueTarget {
  if (issue.cabinetId) return { step: "network", cabinetId: issue.cabinetId }
  if (issue.code === "bad-rcd") return { step: "rcd", panelId: issue.panelId }
  if (
    issue.code === "empty-breaker" ||
    issue.code === "unlabelled-breaker" ||
    issue.code === "missing-room"
  )
    return {
      step: "circuits",
      panelId: issue.panelId,
      moduleId: issue.moduleId,
    }
  return { step: "panel", panelId: issue.panelId }
}

export function Review({ onFix }: { onFix: (target: IssueTarget) => void }) {
  const { site } = useEditor()
  const stats = siteStats(site)
  const issues = siteIssues(site)
  const errors = issues.filter((i) => i.level === "error")
  const warnings = issues.filter((i) => i.level === "warning")
  const tiles = [
    {
      label: "Breakers",
      value: stats.breakers,
      sub: `${stats.breakersWithPoints} described`,
    },
    {
      label: "RCDs",
      value: stats.rcds,
      sub: `${stats.breakersWithRcd} breakers behind one`,
    },
    {
      label: "Things",
      value: stats.points,
      sub: "lights, sockets, appliances",
    },
    {
      label: "Ports",
      value: stats.portsInUse,
      sub: `of ${stats.ports} in use`,
    },
    {
      label: "Rooms",
      value: stats.rooms,
      sub: `on ${stats.floors} floor${stats.floors === 1 ? "" : "s"}`,
    },
  ]
  return (
    <div className="flex flex-col gap-6">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <li key={t.label}>
            <Card size="sm" className="h-full">
              <CardHeader>
                <CardDescription>{t.label}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {t.value}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {t.sub}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {issues.length === 0 ? (
        <Alert>
          <RiCheckboxCircleLine />
          <AlertTitle>Everything is filled in</AlertTitle>
          <AlertDescription>
            Every breaker feeds something and every port has a room.
          </AlertDescription>
        </Alert>
      ) : (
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
            {[...errors, ...warnings].slice(0, 30).map((issue, i) => (
              <li
                key={`${issue.code}-${issue.moduleId ?? issue.port ?? i}`}
                className="flex items-center gap-3 p-3 text-sm"
              >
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
                  onClick={() => onFix(targetOf(issue))}
                >
                  Fix
                </Button>
              </li>
            ))}
          </ul>
          {issues.length > 30 && (
            <p className="text-xs text-muted-foreground">
              And {issues.length - 30} more.
            </p>
          )}
        </section>
      )}

      <Button
        variant="outline"
        className="self-start"
        onClick={() =>
          downloadText(exportFilename(site.name), exportSite(site))
        }
      >
        <RiDownload2Line data-icon="inline-start" />
        Download a backup
      </Button>
    </div>
  )
}
