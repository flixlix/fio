import { SITE_BLOB_SIZE, siteBlob } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useId, useMemo } from "react"

const LIGHT = { stopColor: "oklch(0.75 0.14 237)" }
const DEEP = { stopColor: "oklch(0.7 0.15 239)" }

export function SiteAvatar({
  siteId,
  className,
}: {
  siteId: string
  className?: string
}) {
  const gradient = useId()
  const blob = useMemo(() => siteBlob(siteId), [siteId])
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${SITE_BLOB_SIZE} ${SITE_BLOB_SIZE}`}
      className={cn("size-10 shrink-0", className)}
    >
      <linearGradient
        id={gradient}
        gradientTransform={`rotate(${blob.angle} 0.5 0.5)`}
      >
        <stop offset="0" style={LIGHT} />
        <stop offset="1" style={DEEP} />
      </linearGradient>
      <path d={blob.path} fill={`url(#${gradient})`} />
    </svg>
  )
}
