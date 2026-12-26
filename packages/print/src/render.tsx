import { pdf } from "@react-pdf/renderer"
import { buildSiteIndex } from "@workspace/core"
import type { Site } from "@workspace/core"
import { askForActualSize } from "./actual-size"
import { LabelsDocument } from "./document"
import { loadLabelFonts } from "./fonts"

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" })

export async function renderLabelsPdf(
  site: Site,
  { url, now = new Date() }: { url: string | null; now?: Date }
): Promise<Uint8Array<ArrayBuffer>> {
  const fonts = await loadLabelFonts()
  const blob = await pdf(
    <LabelsDocument
      index={buildSiteIndex(site)}
      fonts={fonts}
      url={url}
      printedOn={dateFormat.format(now)}
    />
  ).toBlob()
  return askForActualSize(new Uint8Array(await blob.arrayBuffer()))
}
