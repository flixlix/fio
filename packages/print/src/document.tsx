import { Document } from "@react-pdf/renderer"
import type { SiteIndex } from "@workspace/core"
import type { LabelFonts } from "./fonts"
import type { LabelsPdfParts } from "./render"
import { StripsPage } from "./strips-page"
import { TablePage } from "./table-page"

export function LabelsDocument({
  index,
  fonts,
  parts: { labels, table, url },
  printedOn,
}: {
  index: SiteIndex
  fonts: LabelFonts
  parts: LabelsPdfParts
  printedOn: string
}) {
  return (
    <Document
      title={`${index.name} labels`}
      creator="fio"
      producer="fio"
      pdfVersion="1.7"
    >
      {labels && (
        <StripsPage index={index} fonts={fonts} printedOn={printedOn} />
      )}
      {(table || url !== null) && (
        <TablePage
          index={index}
          table={table}
          url={url}
          printedOn={printedOn}
        />
      )}
    </Document>
  )
}
