import { Breaker } from "#parts/breaker"
import { Cutout, Label } from "#parts/rail"

const PITCH = 48
const DONE = [
  ["A1", "Main"],
  ["A2", "RCD"],
  ["A3", "Kitchen"],
  ["A4", "Lights"],
] as const

export function DrawScene() {
  return (
    <>
      <rect width={400} height={225} className="art-cover" />
      <g transform="translate(0 41)">
        <Cutout x={34} width={400}>
          {DONE.map(([code], i) => (
            <Breaker key={code} x={i * PITCH} />
          ))}
          <rect
            x={241}
            y={1}
            width={44}
            height={102}
            rx={4}
            className="art-target"
          />
          <path d="M263 44v16M255 52h16" className="art-plus" />
        </Cutout>
        <g transform="translate(33 122)">
          {DONE.map(([code, text], i) => (
            <Label key={code} x={i * PITCH} code={code} text={text} />
          ))}
          <g className="art-fade art-late">
            <Label x={192} code="A5" text="Oven" live />
          </g>
        </g>
      </g>
      <g className="art-drop">
        <g transform="translate(34 41)" className="art-lift">
          <Breaker x={192} live />
        </g>
      </g>
    </>
  )
}
