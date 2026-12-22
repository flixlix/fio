import type { PortView } from "@workspace/core"

import { ItemRow } from "@/components/switch-rows"
import { portDevice, portTitle } from "@/lib/ports"

export function PortRow({
  port,
  current = false,
}: {
  port: PortView
  current?: boolean
}) {
  return (
    <ItemRow
      itemKey={port.key}
      code={`P${port.n}`}
      tone="port"
      title={portTitle(port, port.n)}
      detail={portDevice(port)}
      current={current}
    />
  )
}
