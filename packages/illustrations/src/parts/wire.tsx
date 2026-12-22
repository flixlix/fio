export function Wire({ d, late = false }: { d: string; late?: boolean }) {
  const draw = late ? "art-draw art-late" : "art-draw"
  return (
    <>
      <g transform="translate(0 4)">
        <path d={d} pathLength={1} className={`art-wire-shade ${draw}`} />
      </g>
      <path d={d} pathLength={1} className={`art-wire ${draw}`} />
    </>
  )
}

export function Dot({
  x,
  y,
  end = false,
}: {
  x: number
  y: number
  end?: boolean
}) {
  return (
    <circle
      cx={x}
      cy={y}
      r={8}
      className={end ? "art-dot art-pop art-late" : "art-dot"}
    />
  )
}
