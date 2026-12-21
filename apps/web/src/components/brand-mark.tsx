import { useId } from "react"

import {
  colors,
  lockups,
  paths,
  tileRadius,
  tileSize,
  unlitOpacity,
  wordmarkViewBox,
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

export function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <svg
      role="img"
      aria-label="fio"
      viewBox={wordmarkViewBox}
      className={cn("text-primary", className)}
    >
      <path fill="currentColor" d={paths.word} />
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
