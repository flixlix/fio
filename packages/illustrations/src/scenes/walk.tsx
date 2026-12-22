import { Breaker } from "#parts/breaker"
import { Cutout } from "#parts/rail"

export function WalkScene() {
  return (
    <>
      <rect width={400} height={225} className="art-ground" />
      <path d="M300 96 236 226h138Z" className="art-beam" />
      <path
        d="M300 50h12a4 4 0 0 1 4 4v6c22 6 34 22 36 42h-92c2 -20 14 -36 36 -42v-6a4 4 0 0 1 4 -4Z"
        className="art-lampshade"
      />
      <path d="M292 102a14 14 0 0 0 28 0Z" className="art-bulb" />
      <g className="art-cover art-lift-low">
        <rect x={-20} y={-20} width={206} height={270} rx={16} />
      </g>
      <g transform="translate(-19 28) scale(1.35)">
        <Cutout x={-3} width={146}>
          <Breaker x={-3} />
          <Breaker x={45} live lever="off" />
          <Breaker x={93} />
        </Cutout>
      </g>
      <path
        d="M69 46C69 14 80 12 104 12H270C298 12 306 18 306 52"
        className="art-wire art-dead"
      />
      <g className="art-pop art-late">
        <g className="art-lift">
          <rect
            x={245}
            y={142}
            width={122}
            height={44}
            rx={22}
            className="art-paper"
          />
        </g>
        <circle cx={267} cy={164} r={7} className="art-ring" />
        <text x={282} y={169} className="art-query">
          Hall light
        </text>
      </g>
    </>
  )
}
