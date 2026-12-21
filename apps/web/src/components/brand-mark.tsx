import {
  lockupGeometry,
  wireShapes,
  wordmarkPaths,
} from "@workspace/brand/mark"

import { cn } from "@workspace/ui/lib/utils"

const GEOMETRY = lockupGeometry()
const WIRE = wireShapes()
const WORD = wordmarkPaths

export function BrandMark({
  alt,
  className = "",
}: {
  alt: string
  className?: string
}) {
  const g = GEOMETRY
  return (
    <svg
      role="img"
      aria-label={alt}
      viewBox={`0 ${g.top} ${g.width} ${g.height}`}
      fill="none"
      className={cn("text-foreground", className)}
    >
      <g transform={`translate(${g.markX} ${g.markY}) scale(${g.markScale})`}>
        <path
          d={WIRE.path}
          stroke="currentColor"
          strokeWidth={WIRE.stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={WIRE.ring.cx}
          cy={WIRE.ring.cy}
          r={WIRE.ring.r}
          stroke="currentColor"
          strokeWidth={WIRE.stroke}
        />
        <circle
          cx={WIRE.dot.cx}
          cy={WIRE.dot.cy}
          r={WIRE.dot.r}
          className="fill-brand-accent"
        />
      </g>
      <g transform={`translate(${g.wordX} 0)`}>
        <path fill="currentColor" d={`${WORD.f}${WORD.i}${WORD.o}`} />
        <circle
          cx={WORD.dot.cx}
          cy={WORD.dot.cy}
          r={WORD.dot.r}
          className="fill-brand-accent"
        />
      </g>
    </svg>
  )
}
