import { useId } from "react"
import type { ReactNode } from "react"

export function ListSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="text-sm font-medium text-muted-foreground">
        {title}
      </h2>
      <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border bg-card">
        {children}
      </ul>
    </section>
  )
}
