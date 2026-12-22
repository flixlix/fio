import type { PortView } from "@workspace/core"

export function portTitle(port: PortView | null, n: number) {
  const parts = [port?.room ?? "", port?.jack ?? ""].filter((p) => p !== "")
  return parts.length === 0 ? `Port ${n}` : parts.join(" · ")
}

export function portDevice(port: PortView | null) {
  if (!port) return "Spare"
  if (port.device === "") return "Not in use"
  return port.poe ? `${port.device} · PoE` : port.device
}
