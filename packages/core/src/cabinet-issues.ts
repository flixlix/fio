import type { Issue, IssueLevel } from "./issue-types"
import type { Cabinet } from "./schema"

type PortCheck = {
  when: (port: Cabinet["ports"][number]) => boolean
  level: IssueLevel
  code: Issue["code"]
  message: (port: Cabinet["ports"][number]) => string
}

export function cabinetIssues(cabinet: Cabinet, rooms: Set<string>): Issue[] {
  const counts = new Map<number, number>()
  for (const port of cabinet.ports) {
    counts.set(port.n, (counts.get(port.n) ?? 0) + 1)
  }
  const checks: PortCheck[] = [
    {
      when: (port) => (counts.get(port.n) ?? 0) > 1,
      level: "error",
      code: "duplicate-port",
      message: (port) => `Port ${port.n} appears twice in ${cabinet.name}`,
    },
    {
      when: (port) => port.n > cabinet.portCount,
      level: "error",
      code: "port-out-of-range",
      message: (port) =>
        `Port ${port.n} is beyond the ${cabinet.portCount} ports of ${cabinet.name}`,
    },
    {
      when: (port) => port.roomId !== null && !rooms.has(port.roomId),
      level: "error",
      code: "missing-room",
      message: (port) => `Port ${port.n} is in a room that no longer exists`,
    },
    {
      when: (port) =>
        port.roomId === null && (port.device !== "" || port.jack !== ""),
      level: "warning",
      code: "port-no-room",
      message: (port) => `Port ${port.n} has no room`,
    },
  ]
  return cabinet.ports.flatMap((port) =>
    checks
      .filter((check) => check.when(port))
      .map((check) => ({
        level: check.level,
        code: check.code,
        message: check.message(port),
        cabinetId: cabinet.id,
        port: port.n,
      }))
  )
}
