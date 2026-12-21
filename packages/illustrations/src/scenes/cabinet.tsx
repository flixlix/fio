import { Plug, Port } from "#parts/port"
import { Wire } from "#parts/wire"

const NUMBERS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const PITCH = 50

export function CabinetScene() {
  return (
    <>
      <rect width={640} height={92} className="art-cover art-lift-low" />
      <circle cx={14} cy={14} r={3.5} className="art-hole" />
      <circle cx={626} cy={14} r={3.5} className="art-hole" />
      <g transform="translate(26 38)">
        {NUMBERS.map((n, i) => (
          <Port key={n} x={i * PITCH} number={n} />
        ))}
        <path
          d="M20 44C20 100 60 90 60 200M270 44C270 110 240 90 240 200M320 44C320 110 290 90 290 200M520 44C520 110 480 100 480 200"
          className="art-cable"
        />
        <Plug x={0} />
        <Plug x={250} />
        <Plug x={300} />
        <Plug x={500} />
      </g>
      <Wire d="M146 82C146 160 420 80 420 190" />
      <g transform="translate(26 38)">
        <Plug x={100} live />
      </g>
    </>
  )
}
