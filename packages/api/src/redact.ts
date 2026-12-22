import type { Site } from "@workspace/core"
import type { ShareVisibility } from "@workspace/db"

export function redactSite(site: Site, visibility: ShareVisibility): Site {
  if (visibility === "full") return site
  const { electricianPhone: _hidden, ...shown } = site
  return {
    ...shown,
    cabinets: site.cabinets.map((cabinet) => ({
      ...cabinet,
      ports: cabinet.ports.map((port) => ({ ...port, device: "" })),
    })),
  }
}
