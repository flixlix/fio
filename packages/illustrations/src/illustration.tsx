import { DrawScene } from "./scenes/draw"
import { FindScene } from "./scenes/find"
import { ScanScene } from "./scenes/scan"
import { SearchScene } from "./scenes/search"
import { ShareScene } from "./scenes/share"
import { StickScene } from "./scenes/stick"
import { WalkScene } from "./scenes/walk"

const SCENES = {
  search: SearchScene,
  scan: ScanScene,
  share: ShareScene,
  find: FindScene,
  draw: DrawScene,
  walk: WalkScene,
  stick: StickScene,
}

const VIEW_BOX = "0 0 400 225"

export type IllustrationName = keyof typeof SCENES
export type Play = "still" | "ready" | "run"

export function Illustration({
  name,
  play = "still",
  className = "",
}: {
  name: IllustrationName
  play?: Play
  className?: string
}) {
  const Scene = SCENES[name]
  return (
    <svg
      aria-hidden
      viewBox={VIEW_BOX}
      preserveAspectRatio="xMidYMin slice"
      data-play={play}
      className={`art ${className}`}
    >
      <Scene />
    </svg>
  )
}
