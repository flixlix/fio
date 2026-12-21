import { DRAW, REVEAL } from "./motion"

const PANELS =
  "M48 34h80a12 12 0 0 1 12 12v88a12 12 0 0 1 -12 12h-80a12 12 0 0 1 -12 -12v-88a12 12 0 0 1 12 -12ZM192 34h80a12 12 0 0 1 12 12v88a12 12 0 0 1 -12 12h-80a12 12 0 0 1 -12 -12v-88a12 12 0 0 1 12 -12Z"

const CELLS =
  "M53 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM73 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM93 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM113 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM53 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM73 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM93 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM113 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM197 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM217 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM237 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM257 56h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM197 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM217 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM237 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3ZM257 90h10a3 3 0 0 1 3 3v20a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-20a3 3 0 0 1 3 -3Z"

const BARS =
  "M53 124h42a3 3 0 0 1 3 3v0a3 3 0 0 1 -3 3h-42a3 3 0 0 1 -3 -3v-0a3 3 0 0 1 3 -3ZM197 124h42a3 3 0 0 1 3 3v0a3 3 0 0 1 -3 3h-42a3 3 0 0 1 -3 -3v-0a3 3 0 0 1 3 -3Z"

export function ShareArt() {
  return (
    <>
      <path d={PANELS} className="fill-background stroke-border" />
      <path d={CELLS} className="fill-card stroke-border" />
      <path d={BARS} className="fill-muted" />
      <g className={REVEAL}>
        <rect
          x={90}
          y={90}
          width={16}
          height={26}
          rx={3}
          strokeWidth={2}
          className="fill-background stroke-primary"
        />
        <rect
          x={234}
          y={90}
          width={16}
          height={26}
          rx={3}
          strokeWidth={2}
          className="fill-background stroke-primary"
        />
      </g>
      <path
        d="M144 96 C152 72 168 72 176 96"
        pathLength={1}
        strokeWidth={1.5}
        strokeLinecap="round"
        className={DRAW}
      />
    </>
  )
}
