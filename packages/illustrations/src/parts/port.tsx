export function Port({ x, number }: { x: number; number: string }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <text x={20} y={-7} className="art-number">
        {number}
      </text>
      <rect width={40} height={36} rx={5} className="art-body" />
      <path
        d="M8 6h24a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-4v3a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-3h-4a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2Z"
        className="art-socket"
      />
      <path d="M12 7v5M16 7v5M20 7v5M24 7v5M28 7v5" className="art-pins" />
    </g>
  )
}

export function Plug({ x, live = false }: { x: number; live?: boolean }) {
  const tone = live ? "art-live" : "art-cable-fill"
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={9} y={10} width={22} height={24} rx={3} className="art-clip" />
      <path d="M13 13h14" className="art-seam" />
      <path
        d="M11 28h18v14a5 5 0 0 1 -5 5h-8a5 5 0 0 1 -5 -5Z"
        className={tone}
      />
      <path d="M15 34h10M15 39h10" className="art-grip" />
    </g>
  )
}
