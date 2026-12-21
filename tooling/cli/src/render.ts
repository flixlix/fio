import { layoutPanel, roomIndex, siteIssues, siteStats } from "@workspace/core"
import type { Cabinet, Issue, Panel, Site, Switch } from "@workspace/core"

function switchLine(m: Switch) {
  const label = m.label === "" ? m.type : m.label
  const things = m.things.length > 0 ? ` (${String(m.things.length)})` : ""
  return `${m.code} ${label}${things}`
}

function panelLines(panel: Panel) {
  const head = `Panel ${panel.name} (${panel.id}): ${String(panel.rowCount)} row(s) × ${String(panel.slotsPerRow)} slots`
  const rows = layoutPanel(panel).map(
    (row) =>
      `  Row ${String(row.row)}: ${row.switches.map((p) => switchLine(p.sw)).join(" · ") || "empty"}${row.overflow ? "  [overflow]" : ""}`
  )
  return [head, ...rows]
}

function cabinetLines(cabinet: Cabinet, rooms: ReturnType<typeof roomIndex>) {
  const head = `Cabinet ${cabinet.name} (${cabinet.id}): ${String(cabinet.ports.length)} of ${String(cabinet.portCount)} ports recorded`
  const ports = cabinet.ports
    .toSorted((a, b) => a.n - b.n)
    .map((port) => {
      const room =
        port.roomId === null
          ? "no room"
          : (rooms.get(port.roomId)?.room.name ?? "missing room")
      const extra = [port.jack, port.device, port.poe ? "PoE" : ""].filter(
        (x) => x !== ""
      )
      return `  P${String(port.n)}: ${[room, ...extra].join(", ")}`
    })
  return [head, ...ports]
}

export function issueCounts(issues: readonly Issue[]) {
  return {
    errors: issues.filter((i) => i.level === "error").length,
    warnings: issues.filter((i) => i.level === "warning").length,
  }
}

export function siteLines(site: Site) {
  const stats = siteStats(site)
  const rooms = roomIndex(site)
  const counts = issueCounts(siteIssues(site))
  return [
    `${site.name} (${site.id}) · version ${String(site.version)} · updated ${site.updatedAt}`,
    `${String(stats.floors)} floor(s), ${String(stats.rooms)} room(s) · ${String(stats.breakers)} breaker(s), ${String(stats.rcds)} RCD(s), ${String(stats.things)} thing(s) · ${String(stats.portsInUse)} of ${String(stats.ports)} port(s) in use`,
    ...site.floors.map(
      (f) =>
        `Floor ${f.name}: ${f.rooms.map((r) => `${r.name} (${r.id})`).join(", ") || "no rooms"}`
    ),
    ...site.panels.flatMap((panel) => panelLines(panel)),
    ...site.cabinets.flatMap((cabinet) => cabinetLines(cabinet, rooms)),
    `Issues: ${String(counts.errors)} error(s), ${String(counts.warnings)} warning(s)`,
  ]
}

export function issueLines(issues: readonly Issue[]) {
  return issues.map((i) => `${i.level}: ${i.code}: ${i.message}`)
}
