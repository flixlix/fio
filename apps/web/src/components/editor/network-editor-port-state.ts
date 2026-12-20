import type { Port } from "@workspace/core"

export function portInUse(port: Port | undefined) {
  if (!port) return false
  return port.roomId !== null || port.device !== "" || port.jack !== ""
}
