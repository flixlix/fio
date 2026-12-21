import { PanelMap, Phone, ScreenTitle } from "#parts/phone"
import { Dot, Wire } from "#parts/wire"

export function ShareScene() {
  return (
    <>
      <rect width={400} height={225} className="art-ground" />
      <g transform="translate(40 34) rotate(-5)">
        <Phone>
          <ScreenTitle>My home</ScreenTitle>
          <PanelMap />
        </Phone>
      </g>
      <g transform="translate(250 24) rotate(5)">
        <Phone>
          <ScreenTitle>My home</ScreenTitle>
          <PanelMap />
        </Phone>
      </g>
      <Wire d="M122 140C180 140 164 64 206 64C250 64 236 144 312 144" />
      <Dot x={122} y={140} />
      <Dot x={312} y={144} end />
    </>
  )
}
