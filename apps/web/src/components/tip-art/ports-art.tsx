import { DRAW, REVEAL } from "./motion"

const PORTS =
  "M47 42h16a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3ZM77 42h16a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3ZM137 42h16a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3ZM167 42h16a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3ZM197 42h16a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3ZM227 42h16a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3ZM257 42h16a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3Z"

export function PortsArt() {
  return (
    <>
      <rect
        x={32}
        y={30}
        width={256}
        height={48}
        rx={10}
        className="fill-background stroke-border"
      />
      <path d={PORTS} className="fill-card stroke-border" />
      <rect
        x={104}
        y={42}
        width={22}
        height={18}
        rx={3}
        strokeWidth={2}
        className="fill-card stroke-primary"
      />
      <text
        y={71}
        fontSize={8}
        textAnchor="middle"
        className="fill-muted-foreground"
      >
        <tspan x={55}>1</tspan>
        <tspan x={85}>2</tspan>
        <tspan x={145}>4</tspan>
        <tspan x={175}>5</tspan>
        <tspan x={205}>6</tspan>
        <tspan x={235}>7</tspan>
        <tspan x={265}>8</tspan>
      </text>
      <text
        x={115}
        y={71}
        fontSize={8}
        textAnchor="middle"
        className="fill-primary"
      >
        3
      </text>
      <path
        d="M115 74 C115 108 160 100 160 128"
        pathLength={1}
        strokeWidth={1.5}
        strokeLinecap="round"
        className={DRAW}
      />
      <g className={REVEAL}>
        <rect
          x={120}
          y={128}
          width={80}
          height={28}
          rx={14}
          className="fill-background stroke-border"
        />
        <text
          x={160}
          y={146}
          fontSize={12}
          textAnchor="middle"
          className="fill-foreground"
        >
          Kitchen
        </text>
      </g>
    </>
  )
}
