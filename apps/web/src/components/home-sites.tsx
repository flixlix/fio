import { RiAddLine, RiArrowRightSLine } from "@remixicon/react"
import { Link, useRouter } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"

import { LegalLinks } from "@/components/legal-page"
import { AccountBar } from "@/components/account-bar"
import { SiteActionsMenu } from "@/components/site-actions-menu"
import { SiteAvatar } from "@/components/site-avatar"
import { editedAgo, mappedLine } from "@/data/home-sites"
import type { HomeSite } from "@/data/home-sites"
import { RISE, riseDelay } from "@/lib/motion"

const FIRST_ROW = 4

const GRID =
  "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_70%_20%,color-mix(in_oklch,var(--color-primary)_7%,transparent),transparent),linear-gradient(to_right,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px)] bg-[size:100%_100%,2.5rem_2.5rem,2.5rem_2.5rem] mask-[radial-gradient(ellipse_80%_70%_at_60%_40%,black,transparent)]"

function SiteRow({ site, index }: { site: HomeSite; index: number }) {
  const router = useRouter()
  const params = useMemo(() => ({ siteId: site.id }), [site.id])
  const mapped = mappedLine(site.stats)
  const link = (
    <Link
      to="/s/$siteId"
      params={params}
      className="group flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pr-4 pl-4 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
    >
      <SiteAvatar siteId={site.id} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium">{site.name}</span>
          {site.demo && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground/80">
              Demo
            </span>
          )}
        </span>
        <span className="text-sm text-muted-foreground">
          {mapped === "" ? "" : `${mapped} · `}
          {editedAgo(site.updatedAt)}
        </span>
      </span>
      {site.demo && (
        <RiArrowRightSLine
          aria-hidden
          className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5"
        />
      )}
    </Link>
  )
  return (
    <li
      className={cn(
        RISE,
        riseDelay(FIRST_ROW + index),
        "relative border-b transition-colors last:border-b-0 hover:bg-muted/60 has-data-open:bg-muted/60"
      )}
    >
      {site.demo ? (
        link
      ) : (
        <SiteActionsMenu
          site={site}
          onChanged={async () => {
            await router.invalidate()
          }}
        >
          {link}
        </SiteActionsMenu>
      )}
    </li>
  )
}

export function HomeSites({ sites }: { sites: HomeSite[] }) {
  const after = FIRST_ROW + sites.length
  return (
    <section
      aria-labelledby="your-sites"
      className="relative isolate flex flex-col overflow-hidden bg-muted/60 px-5 pt-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] lg:justify-center lg:px-16"
    >
      <div aria-hidden className={GRID} />
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        <div
          className={cn(
            RISE,
            riseDelay(FIRST_ROW - 1),
            "flex items-baseline justify-between"
          )}
        >
          <h2 id="your-sites" className="text-lg font-semibold tracking-tight">
            Your sites
          </h2>
          <span className="text-sm text-muted-foreground tabular-nums">
            {sites.length}
          </span>
        </div>
        <ul className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs">
          {sites.map((site, i) => (
            <SiteRow key={site.id} site={site} index={i} />
          ))}
        </ul>
        <Link
          to="/setup"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            RISE,
            riseDelay(after),
            "h-11 bg-card"
          )}
        >
          <RiAddLine data-icon="inline-start" />
          Set up a new site
        </Link>
        <div className={cn(RISE, riseDelay(after + 1), "pt-2")}>
          <AccountBar />
        </div>
        <LegalLinks className={cn(RISE, riseDelay(after + 2), "pt-4")} />
      </div>
    </section>
  )
}
