import { useId } from "react"

import {
  colors,
  lockups,
  paths,
  tileRadius,
  tileSize,
  unlitOpacity,
} from "@workspace/brand/mark"

import { cn } from "@workspace/ui/lib/utils"

export function BrandMark({
  alt,
  className = "",
}: {
  alt: string
  className?: string
}) {
  const clip = useId()
  return (
    <svg
      role="img"
      aria-label={alt}
      viewBox={lockups.filled.viewBox}
      className={cn("text-primary", className)}
    >
      <clipPath id={clip}>
        <rect width={tileSize} height={tileSize} rx={tileRadius} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width={tileSize} height={tileSize} fill={colors.primary} />
        <path
          fill="#fff"
          fillOpacity={unlitOpacity.onPrimary}
          d={paths.tileUnlit}
        />
        <path fill="#fff" d={paths.tileLive} />
      </g>
      <path
        fill="currentColor"
        transform={lockups.filled.word}
        d={paths.word}
      />
    </svg>
  )
}
