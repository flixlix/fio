import { Document } from "@react-pdf/renderer"
import type { SiteIndex } from "@workspace/core"
import type { LabelFonts } from "./fonts"
import { StripsPage } from "./strips-page"
import { TablePage } from "./table-page"

export function LabelsDocument({
  index,
  fonts,
  url,
  printedOn,
}: {
  index: SiteIndex
  fonts: LabelFonts
  url: string | null
  printedOn: string
}) {
  return (
    <Document
      title={`${index.name} labels`}
      creator="fio"
      producer="fio"
      pdfVersion="1.7"
    >
      <StripsPage index={index} fonts={fonts} printedOn={printedOn} />
      <TablePage index={index} url={url} printedOn={printedOn} />
    </Document>
  )
}
