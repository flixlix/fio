import { REVEAL } from "./motion"

const ROW =
  "M46 96h24a6 6 0 0 1 6 6v40a6 6 0 0 1 -6 6h-24a6 6 0 0 1 -6 -6v-40a6 6 0 0 1 6 -6ZM86 96h24a6 6 0 0 1 6 6v40a6 6 0 0 1 -6 6h-24a6 6 0 0 1 -6 -6v-40a6 6 0 0 1 6 -6ZM126 96h24a6 6 0 0 1 6 6v40a6 6 0 0 1 -6 6h-24a6 6 0 0 1 -6 -6v-40a6 6 0 0 1 6 -6ZM166 96h24a6 6 0 0 1 6 6v40a6 6 0 0 1 -6 6h-24a6 6 0 0 1 -6 -6v-40a6 6 0 0 1 6 -6ZM206 96h24a6 6 0 0 1 6 6v40a6 6 0 0 1 -6 6h-24a6 6 0 0 1 -6 -6v-40a6 6 0 0 1 6 -6ZM246 96h24a6 6 0 0 1 6 6v40a6 6 0 0 1 -6 6h-24a6 6 0 0 1 -6 -6v-40a6 6 0 0 1 6 -6Z"

export function SearchArt() {
  return (
    <>
      <rect
        x={40}
        y={26}
        width={236}
        height={36}
        rx={18}
        className="fill-background stroke-border"
      />
      <circle
        cx={61}
        cy={43}
        r={6}
        strokeWidth={1.5}
        className="fill-none stroke-muted-foreground"
      />
      <path
        d="M65.5 47.5 70 52"
        strokeWidth={1.5}
        strokeLinecap="round"
        className="stroke-muted-foreground"
      />
      <text x={80} y={48} fontSize={13} className="fill-foreground">
        kitchen oven
      </text>
      <path d={ROW} className="fill-background stroke-border" />
      <text
        y={138}
        fontSize={10}
        textAnchor="middle"
        className="fill-muted-foreground"
      >
        <tspan x={58}>F1</tspan>
        <tspan x={98}>F2</tspan>
        <tspan x={138}>F3</tspan>
        <tspan x={218}>F5</tspan>
        <tspan x={258}>F6</tspan>
      </text>
      <text
        x={178}
        y={138}
        fontSize={10}
        textAnchor="middle"
        className="fill-muted-foreground"
      >
        F4
      </text>
      <g className={REVEAL}>
        <rect
          x={160}
          y={96}
          width={36}
          height={52}
          rx={6}
          strokeWidth={2}
          className="fill-background stroke-primary"
        />
        <text
          x={178}
          y={138}
          fontSize={10}
          fontWeight={600}
          textAnchor="middle"
          className="fill-primary"
        >
          F4
        </text>
      </g>
    </>
  )
}
