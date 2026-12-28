import { pdf } from "@react-pdf/renderer"
import { buildSiteIndex } from "@workspace/core"
import type { Site } from "@workspace/core"
import { askForActualSize } from "./actual-size"
import { LabelsDocument } from "./document"
import { loadLabelFonts } from "./fonts"

export type LabelsPdfParts = {
  labels: boolean
  table: boolean
  url: string | null
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" })

export async function renderLabelsPdf(
  site: Site,
  { now = new Date(), ...parts }: LabelsPdfParts & { now?: Date }
): Promise<Uint8Array<ArrayBuffer>> {
  const fonts = await loadLabelFonts()
  const blob = await pdf(
    <LabelsDocument
      index={buildSiteIndex(site)}
      fonts={fonts}
      parts={parts}
      printedOn={dateFormat.format(now)}
    />
  ).toBlob()
  return askForActualSize(new Uint8Array(await blob.arrayBuffer()))
}
