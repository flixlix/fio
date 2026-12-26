import { useMemo, useState } from "react"
import type { ReactNode } from "react"

import { PanelPeekContext } from "@/lib/panel-peek"

export function PanelPeekProvider({ children }: { children: ReactNode }) {
  const [peekedId, setPeekedId] = useState("")
  const value = useMemo(() => ({ peekedId, peek: setPeekedId }), [peekedId])
  return <PanelPeekContext value={value}>{children}</PanelPeekContext>
}
