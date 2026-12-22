import type { ReactNode } from "react"

export function Phone({ children }: { children: ReactNode }) {
  return (
    <g className="art-lift">
      <rect width={112} height={226} rx={22} className="art-bezel" />
      <rect
        x={5}
        y={5}
        width={102}
        height={216}
        rx={17.5}
        className="art-screen"
      />
      <rect x={41} y={11} width={30} height={8} rx={4} className="art-bezel" />
      {children}
    </g>
  )
}

const ROWS = ["a", "b", "c"]
const CELLS = ["1", "2", "3", "4", "5"]
const ROW_PITCH = 38
const CELL_PITCH = 17
const LIT = "b4"

export function PanelMap() {
  return (
    <g transform="translate(14 60)">
      {ROWS.map((row, r) => (
        <g key={row} transform={`translate(0 ${r * ROW_PITCH})`}>
          {CELLS.map((cell, c) => (
            <rect
              key={cell}
              x={c * CELL_PITCH}
              width={15}
              height={32}
              rx={4}
              className="art-cell"
            />
          ))}
          {CELLS.map(
            (cell, c) =>
              row + cell === LIT && (
                <rect
                  key={cell}
                  x={c * CELL_PITCH}
                  width={15}
                  height={32}
                  rx={4}
                  className="art-live art-pop art-late"
                />
              )
          )}
        </g>
      ))}
    </g>
  )
}

export function ScreenTitle({ children }: { children: string }) {
  return (
    <text x={14} y={44} className="art-title">
      {children}
    </text>
  )
}
