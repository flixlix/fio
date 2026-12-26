import { useMemo, useState } from "react"
import type { ReactNode } from "react"

import { PanelPeekContext } from "@/lib/panel-peek"

export function PanelPeekProvider({ children }: { children: ReactNode }) {
  const [peeked, setPeeked] = useState("")
  const value = useMemo(() => ({ peeked, peek: setPeeked }), [peeked])
  return <PanelPeekContext value={value}>{children}</PanelPeekContext>
}
