import { PortsArt } from "./ports-art"
import { QrArt } from "./qr-art"
import { SearchArt } from "./search-art"
import { ShareArt } from "./share-art"

const ARTS = {
  search: SearchArt,
  qr: QrArt,
  share: ShareArt,
  ports: PortsArt,
}

export type TipArtName = keyof typeof ARTS

export function TipArt({ name }: { name: TipArtName }) {
  const Art = ARTS[name]
  return (
    <svg
      aria-hidden
      viewBox="0 0 320 180"
      className="w-full rounded-2xl border bg-card"
    >
      <Art />
    </svg>
  )
}
