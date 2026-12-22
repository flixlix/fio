import { Breaker } from "#parts/breaker"
import { Qr } from "#parts/qr"
import { Cutout, Label } from "#parts/rail"

const PITCH = 48
const LABELS = [
  ["A3", "Kitchen"],
  ["A4", "Lights"],
  ["A5", "Oven"],
  ["A6", "Bath"],
  ["A7", "Hall"],
  ["A8", "Living"],
] as const

export function StickScene() {
  return (
    <>
      <rect width={400} height={225} className="art-cover" />
      <g transform="translate(0 41)">
        <Cutout x={-3} width={294}>
          {LABELS.map(([code], i) => (
            <Breaker key={code} x={i * PITCH} />
          ))}
        </Cutout>
      </g>
      <g transform="translate(-4 162)">
        <g className="art-stick">
          <g className="art-lift-low">
            <rect width={288} height={26} className="art-paper" />
          </g>
          {LABELS.map(([code, text], i) => (
            <Label key={code} x={i * PITCH} code={code} text={text} />
          ))}
        </g>
      </g>
      <g transform="translate(0 4) rotate(5 344 104)">
        <g className="art-stamp">
          <g className="art-lift">
            <rect
              x={304}
              y={58}
              width={82}
              height={98}
              rx={8}
              className="art-paper"
            />
          </g>
          <Qr transform="translate(313.5 67.5) scale(3)" />
          <text x={345} y={146} className="art-caption">
            Scan me
          </text>
        </g>
      </g>
    </>
  )
}
