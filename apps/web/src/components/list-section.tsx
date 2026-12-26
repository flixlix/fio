import type { PanelSwitch } from "@workspace/core"
import { useId } from "react"
import type { ReactNode } from "react"

import { CodeBadge } from "@/components/code-badge"

export function ListSection({
  title,
  sw,
  children,
}: {
  title: string
  sw?: PanelSwitch
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2
        id={id}
        className="flex items-center gap-2 text-sm font-medium text-muted-foreground"
      >
        {sw && <CodeBadge code={sw.code} tone={sw.type} size="sm" />}
        {title}
      </h2>
      <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border bg-card">
        {children}
      </ul>
    </section>
  )
}
