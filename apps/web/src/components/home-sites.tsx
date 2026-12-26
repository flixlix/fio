import { RiAddLine } from "@remixicon/react"
import { Link, useRouter } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"

import { LegalLinks } from "@/components/legal-page"
import { AccountBar } from "@/components/account-bar"
import { BrandMark } from "@/components/brand-mark"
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
      className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pr-4 pl-4 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
    >
      <SiteAvatar siteId={site.id} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{site.name}</span>
        <span className="text-sm text-muted-foreground">
          {mapped === "" ? "" : `${mapped} · `}
          {editedAgo(site.updatedAt)}
        </span>
      </span>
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
      <SiteActionsMenu
        site={site}
        onChanged={async () => {
          await router.invalidate()
        }}
      >
        {link}
      </SiteActionsMenu>
    </li>
  )
}

function PhoneIntro({ empty }: { empty: boolean }) {
  return (
    <div className="flex flex-col gap-10 pb-4 lg:hidden">
      <BrandMark alt="fio" className="h-6 w-auto self-start" />
      {empty && (
        <p
          className={cn(
            RISE,
            "text-2xl leading-snug font-semibold tracking-tight text-balance"
          )}
        >
          Write down once what each breaker turns off.{" "}
          <span className="text-muted-foreground">Next time, just search.</span>
        </p>
      )}
    </div>
  )
}

export function HomeSites({ sites }: { sites: HomeSite[] }) {
  const empty = sites.length === 0
  const after = FIRST_ROW + Math.max(sites.length, 1)
  return (
    <section
      aria-labelledby="your-sites"
      className="relative isolate flex flex-col overflow-hidden bg-muted/60 px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] lg:justify-center lg:px-16 lg:pt-8"
    >
      <div aria-hidden className={GRID} />
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        <PhoneIntro empty={empty} />
        <div
          className={cn(
            RISE,
            riseDelay(FIRST_ROW - 1),
            "flex items-baseline justify-between",
            empty && "max-lg:hidden"
          )}
        >
          <h2 id="your-sites" className="text-lg font-semibold tracking-tight">
            Your homes
          </h2>
          <span className="text-sm text-muted-foreground tabular-nums">
            {sites.length}
          </span>
        </div>
        {empty ? (
          <p
            className={cn(
              RISE,
              riseDelay(FIRST_ROW),
              "rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-balance text-muted-foreground max-lg:hidden"
            )}
          >
            No homes yet. Set one up, or try fio with example data.
          </p>
        ) : (
          <ul className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs">
            {sites.map((site, i) => (
              <SiteRow key={site.id} site={site} index={i} />
            ))}
          </ul>
        )}
        <Link
          to="/setup"
          className={cn(
            buttonVariants({
              variant: empty ? "default" : "outline",
              size: "lg",
            }),
            RISE,
            riseDelay(after),
            empty ? "h-11" : "h-11 bg-card"
          )}
        >
          <RiAddLine data-icon="inline-start" />
          Set up a new home
        </Link>
        <div className={cn(RISE, riseDelay(after + 1), "pt-2")}>
          <AccountBar />
        </div>
        <LegalLinks className={cn(RISE, riseDelay(after + 2), "pt-4")} />
      </div>
    </section>
  )
}
