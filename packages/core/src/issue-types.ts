export type IssueLevel = "error" | "warning"

export type Issue = {
  level: IssueLevel
  code:
    | "duplicate-code"
    | "bad-feed"
    | "missing-room"
    | "row-overflow"
    | "empty-breaker"
    | "unlabelled-breaker"
    | "port-out-of-range"
    | "duplicate-port"
    | "port-no-room"
    | "duplicate-id"
  message: string
  panelId?: string
  switchId?: string
  cabinetId?: string
  port?: number
}
