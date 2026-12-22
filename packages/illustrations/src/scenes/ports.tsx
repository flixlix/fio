import { Plug, Port } from "#parts/port"
import { Dot, Wire } from "#parts/wire"

const NUMBERS = ["1", "2", "3", "4", "5", "6", "7", "8"]
const PITCH = 48

export function PortsScene() {
  return (
    <>
      <rect width={400} height={225} className="art-ground" />
      <rect
        x={-10}
        y={-10}
        width={420}
        height={106}
        className="art-cover art-lift-low"
      />
      <circle cx={10} cy={20} r={3.5} className="art-hole" />
      <circle cx={390} cy={20} r={3.5} className="art-hole" />
      <g transform="translate(12 40)">
        {NUMBERS.map((n, i) => (
          <Port key={n} x={i * PITCH} number={n} />
        ))}
        <path
          d="M20 44V200M260 44C260 110 292 90 292 200M308 44C308 110 332 100 332 200"
          className="art-cable"
        />
        <Plug x={0} />
        <Plug x={240} />
        <Plug x={288} />
      </g>
      <Wire d="M128 84C128 150 176 178 214 156" />
      <g transform="translate(12 40)">
        <Plug x={96} live />
      </g>
      <g className="art-pop art-late">
        <g className="art-lift">
          <rect
            x={200}
            y={134}
            width={104}
            height={44}
            rx={22}
            className="art-paper"
          />
        </g>
        <text x={236} y={161} className="art-query">
          Kitchen
        </text>
      </g>
      <Dot x={220} y={156} end />
    </>
  )
}
