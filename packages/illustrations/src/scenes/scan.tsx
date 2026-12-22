import { PanelMap, Phone, ScreenTitle } from "#parts/phone"
import { Qr } from "#parts/qr"
import { Dot, Wire } from "#parts/wire"

export function ScanScene() {
  return (
    <>
      <rect width={400} height={225} className="art-ground" />
      <rect
        x={34}
        y={22}
        width={232}
        height={240}
        rx={16}
        className="art-edge"
      />
      <rect
        x={40}
        y={28}
        width={220}
        height={230}
        rx={11}
        className="art-cover"
      />
      <path d="M34 62h-4v26h4M34 176h-4v26h4" className="art-hinge" />
      <rect
        x={236}
        y={104}
        width={9}
        height={44}
        rx={4.5}
        className="art-hole"
      />
      <g transform="rotate(-3 118 118)">
        <g className="art-lift-low">
          <rect
            x={64}
            y={58}
            width={106}
            height={126}
            rx={8}
            className="art-paper"
          />
        </g>
        <Qr transform="translate(75 69) scale(4)" />
        <text x={117} y={172} className="art-caption">
          Scan me
        </text>
        <rect
          x={70}
          y={66}
          width={94}
          height={3}
          rx={1.5}
          className="art-live art-scan"
        />
      </g>
      <g transform="translate(246 30) rotate(7)">
        <Phone>
          <ScreenTitle>My home</ScreenTitle>
          <PanelMap />
        </Phone>
      </g>
      <Wire d="M170 88C222 74 212 154 304 152" />
      <Dot x={170} y={88} />
      <Dot x={304} y={152} end />
    </>
  )
}
