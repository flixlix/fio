type Lever = "on" | "off" | "reset"

const LEVERS: Record<Lever, string> = {
  on: "art-lever",
  off: "art-lever art-lever-off",
  reset: "art-lever art-lever-reset",
}

export function Breaker({
  x,
  lever = "on",
  live = false,
}: {
  x: number
  lever?: Lever
  live?: boolean
}) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect width={46} height={104} rx={4} className="art-body" />
      <circle cx={23} cy={13} r={5.5} className="art-hole" />
      <path d="M19.5 13h7" className="art-slot" />
      <circle cx={23} cy={91} r={5.5} className="art-hole" />
      <path d="M19.5 91h7" className="art-slot" />
      <rect y={78} width={46} height={4} className="art-shade" />
      <rect y={25} width={46} height={54} className="art-face" />
      <path d="M0 25h46M0 79h46" className="art-seam" />
      <rect x={12} y={31} width={22} height={42} rx={5} className="art-hole" />
      <g className={LEVERS[lever]}>
        <rect
          x={14}
          y={35}
          width={18}
          height={19}
          rx={3.5}
          className="art-shade"
        />
        <rect
          x={14}
          y={33}
          width={18}
          height={19}
          rx={3.5}
          className={live ? "art-live" : "art-knob"}
        />
        <path d="M18 47.5h10" className="art-grip" />
      </g>
    </g>
  )
}
