const ROWS = ["top", "middle", "bottom"]
const CELLS = ["1", "2", "3", "4", "5", "6"]
const ROW_PITCH = 40
const CELL_PITCH = 16

function HouseDoor() {
  return (
    <g>
      <rect x={22} y={34} width={92} height={172} className="art-edge" />
      <rect x={29} y={41} width={78} height={165} className="art-cover" />
      <rect x={39} y={53} width={58} height={56} rx={3} className="art-edge" />
      <rect x={39} y={119} width={58} height={72} rx={3} className="art-edge" />
      <circle cx={100} cy={126} r={4} className="art-knob" />
    </g>
  )
}

export function FindScene() {
  return (
    <>
      <rect width={400} height={225} className="art-ground" />
      <rect y={206} width={400} height={20} className="art-edge" />
      <path d="M0 206h400" className="art-seam" />
      <HouseDoor />
      <path d="M238 0V40" className="art-wire" />
      <g className="art-lift-low">
        <rect
          x={176}
          y={36}
          width={124}
          height={146}
          rx={12}
          className="art-face"
        />
      </g>
      <rect
        x={183}
        y={43}
        width={110}
        height={132}
        rx={7}
        className="art-recess"
      />
      <g transform="translate(191 52)">
        {ROWS.map((row, r) => (
          <g key={row} transform={`translate(0 ${r * ROW_PITCH})`}>
            {CELLS.map((cell, c) => (
              <g key={cell} transform={`translate(${c * CELL_PITCH} 0)`}>
                <rect width={14} height={34} rx={2.5} className="art-body" />
                <rect
                  x={4}
                  y={9}
                  width={6}
                  height={8}
                  rx={1.5}
                  className="art-knob"
                />
              </g>
            ))}
          </g>
        ))}
      </g>
      <rect
        x={176}
        y={36}
        width={124}
        height={146}
        rx={12}
        className="art-cover art-shut"
      />
      <g className="art-door">
        <g className="art-lift">
          <path
            d="M300 36 352 24a5 5 0 0 1 6 5V189a5 5 0 0 1 -6 5L300 182Z"
            className="art-cover"
          />
        </g>
        <rect
          x={344}
          y={96}
          width={5}
          height={26}
          rx={2.5}
          className="art-hole"
        />
      </g>
    </>
  )
}
