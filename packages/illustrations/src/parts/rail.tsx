import type { ReactNode } from "react"

export function Cutout({
  x,
  width,
  children,
}: {
  x: number
  width: number
  children: ReactNode
}) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect
        x={-6}
        y={-6}
        width={width}
        height={116}
        rx={9}
        className="art-recess"
      />
      <rect x={-6} y={42} width={width} height={20} className="art-metal" />
      <path d={`M-6 46h${width}M-6 58h${width}`} className="art-seam" />
      {children}
    </g>
  )
}

export function Label({
  x,
  code,
  text,
  live = false,
}: {
  x: number
  code: string
  text: string
  live?: boolean
}) {
  return (
    <g transform={`translate(${x} 0)`} className={live ? "art-label-live" : ""}>
      <rect width={48} height={26} className="art-paper" />
      {live && (
        <rect width={48} height={26} className="art-live art-fade art-late" />
      )}
      <text x={5} y={10.5} className="art-code">
        {code}
      </text>
      <text x={5} y={20.5} className="art-name">
        {text}
      </text>
      <path d="M48 0v26" className="art-seam" />
    </g>
  )
}
