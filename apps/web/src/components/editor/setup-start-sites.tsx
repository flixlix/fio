import type { SiteSummary } from "@workspace/core"
import { Separator } from "@workspace/ui/components/separator"
import { RiHome4Line } from "@remixicon/react"

import { SiteLinkButton } from "@/components/editor/site-link-button"

export function SiteList({ sites }: { sites: SiteSummary[] }) {
  if (sites.length === 0) return null
  return (
    <>
      <Separator />
      <section className="flex flex-col gap-2" aria-labelledby="your-sites">
        <h2
          id="your-sites"
          className="text-sm font-medium text-muted-foreground"
        >
          On this device
        </h2>
        <ul className="flex flex-col divide-y rounded-2xl border">
          {sites.map((s) => (
            <li key={s.id} className="flex items-center gap-3 p-3">
              <RiHome4Line
                aria-hidden
                className="size-4 text-muted-foreground"
              />
              <span className="min-w-0 flex-1 truncate font-medium">
                {s.name}
              </span>
              <SiteLinkButton
                siteId={s.id}
                target="setup"
                size="sm"
                variant="ghost"
              >
                Setup
              </SiteLinkButton>
              <SiteLinkButton
                siteId={s.id}
                target="edit"
                size="sm"
                variant="secondary"
              >
                Edit
              </SiteLinkButton>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
