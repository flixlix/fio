import { KIND_ICONS, KIND_LABELS } from "@/components/kinds"
import type { ThingKind } from "@workspace/core"

export function KindIcon({
  kind,
  className = "",
}: {
  kind: ThingKind
  className?: string
}) {
  const Icon = KIND_ICONS[kind]
  return (
    <>
      <Icon aria-hidden className={className} />
      <span className="sr-only">{KIND_LABELS[kind]}</span>
    </>
  )
}
