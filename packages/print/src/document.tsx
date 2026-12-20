import { Document } from "@react-pdf/renderer"
import type { Site } from "@workspace/core"
import { StripsPage } from "./strips-page"
import { TablePage } from "./table-page"

export type LabelOptions = { url: string | null }

export function LabelsDocument({
  site,
  options,
}: {
  site: Site
  options: LabelOptions
}) {
  return (
    <Document title={`${site.name} labels`} creator="fio" producer="fio">
      <StripsPage site={site} />
      <TablePage site={site} url={options.url} />
    </Document>
  )
}
