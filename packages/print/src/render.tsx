import { pdf } from "@react-pdf/renderer"
import type { Site } from "@workspace/core"
import { LabelsDocument } from "./document"
import type { LabelOptions } from "./document"

export async function renderLabelsPdf(
  site: Site,
  options: LabelOptions
): Promise<Uint8Array<ArrayBuffer>> {
  const blob = await pdf(
    <LabelsDocument site={site} options={options} />
  ).toBlob()
  return new Uint8Array(await blob.arrayBuffer())
}
