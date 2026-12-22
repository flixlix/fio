import { Breaker } from "#parts/breaker"
import { Cutout, Label } from "#parts/rail"
import { Dot, Wire } from "#parts/wire"

const PITCH = 48
const LABELS = [
  ["F1", "Main"],
  ["F2", "Hall"],
  ["F3", "Fridge"],
  ["F4", "Bath"],
  ["F5", "Living"],
  ["F6", "Oven"],
  ["F7", "Attic"],
  ["F8", "Garage"],
  ["F9", "Spare"],
] as const
const FOUND = "F6"

export function SearchScene() {
  return (
    <>
      <rect width={400} height={225} className="art-cover" />
      <g transform="translate(0 84)">
        <Cutout x={-16} width={460}>
          {LABELS.map(([code], i) => (
            <Breaker
              key={code}
              x={i * PITCH}
              live={code === FOUND}
              lever={code === FOUND ? "reset" : "on"}
            />
          ))}
        </Cutout>
        <g transform="translate(-17 115)">
          {LABELS.map(([code, text], i) => (
            <Label
              key={code}
              x={i * PITCH}
              code={code}
              text={text}
              live={code === FOUND}
            />
          ))}
        </g>
      </g>
      <g className="art-lift">
        <rect
          x={64}
          y={18}
          width={248}
          height={40}
          rx={20}
          className="art-paper"
        />
      </g>
      <circle cx={86} cy={37} r={6} className="art-lens" />
      <path d="M90.5 41.5 95 46" className="art-lens" />
      <g className="art-type">
        <text x={106} y={43} className="art-query">
          kitchen oven
        </text>
      </g>
      <Wire d="M291 38C291 82 247 52 247 96" />
      <Dot x={291} y={38} />
    </>
  )
}
