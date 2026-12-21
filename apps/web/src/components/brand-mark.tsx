import { useId } from "react"

import {
  colors,
  lockups,
  pair,
  paths,
  tileRadius,
  tileSize,
  unlitOpacity,
} from "@workspace/brand/mark"

import { cn } from "@workspace/ui/lib/utils"

function Tile() {
  const clip = useId()
  return (
    <>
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
    </>
  )
}

export function BrandGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${tileSize} ${tileSize}`}
      className={className}
    >
      <Tile />
    </svg>
  )
}

export function NetworkGlyph({ className = "" }: { className?: string }) {
  const clip = useId()
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${tileSize} ${tileSize}`}
      className={className}
    >
      <clipPath id={clip}>
        <rect width={tileSize} height={tileSize} rx={tileRadius} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width={tileSize} height={tileSize} fill={colors.primary} />
        <g
          fill="none"
          stroke="#fff"
          strokeLinecap="round"
          strokeWidth={pair.stroke}
        >
          <path strokeOpacity={unlitOpacity.onPrimary} d={pair.unlit} />
          <path d={pair.live} />
        </g>
      </g>
    </svg>
  )
}

export function BrandMark({
  alt,
  className = "",
}: {
  alt: string
  className?: string
}) {
  return (
    <svg
      role="img"
      aria-label={alt}
      viewBox={lockups.filled.viewBox}
      className={cn("text-primary", className)}
    >
      <Tile />
      <path
        fill="currentColor"
        transform={lockups.filled.word}
        d={paths.word}
      />
    </svg>
  )
}
