const MODULES =
  "M8 0h1v2h-1zM10 0h2v1h-2zM12 1h1v2h-1zM9 3h2v1h-2zM11 4h1v2h-1zM8 5h1v2h-1zM10 6h1v1h-1zM12 6h1v1h-1zM0 8h2v1h-2zM3 8h1v2h-1zM5 8h2v1h-2zM8 8h2v1h-2zM11 8h3v1h-3zM16 8h1v1h-1zM18 8h3v1h-3zM1 10h1v1h-1zM4 10h3v1h-3zM9 10h1v2h-1zM12 10h2v1h-2zM15 9h1v2h-1zM17 10h2v1h-2zM20 10h1v2h-1zM0 12h1v1h-1zM2 12h2v1h-2zM6 12h1v1h-1zM10 12h2v1h-2zM14 12h2v1h-2zM17 12h2v1h-2zM8 14h1v2h-1zM10 14h3v1h-3zM14 14h1v2h-1zM16 14h3v1h-3zM20 14h1v1h-1zM9 16h2v1h-2zM12 16h1v2h-1zM15 16h2v1h-2zM18 16h1v2h-1zM8 18h1v1h-1zM10 18h1v2h-1zM13 18h3v1h-3zM17 18h1v1h-1zM19 18h2v1h-2zM8 20h2v1h-2zM12 20h2v1h-2zM15 20h1v1h-1zM17 20h3v1h-3z"

function Finder({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={0.5}
        y={0.5}
        width={6}
        height={6}
        rx={1.4}
        className="art-finder"
      />
      <rect x={2} y={2} width={3} height={3} rx={0.8} className="art-ink" />
    </g>
  )
}

export function Qr({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <path d={MODULES} className="art-ink" />
      <Finder x={0} y={0} />
      <Finder x={14} y={0} />
      <Finder x={0} y={14} />
    </g>
  )
}
