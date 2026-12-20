import { RiArrowRightSLine } from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { useMemo } from "react"

import { needCopy } from "@/lib/find-needs"
import type { Need } from "@/lib/find-needs"
import { useSite } from "@/lib/site-context"

const order: readonly Need[] = ["off", "job", "code"]

function NeedLink({ need }: { need: Need }) {
  const { params, index } = useSite()
  const search = useMemo(() => ({ need }), [need])
  const { title, hint, icon: Icon } = needCopy(need, index)
  return (
    <li>
      <Link
        to="/s/$siteId"
        params={params}
        search={search}
        className="flex min-h-20 items-center gap-4 rounded-3xl border bg-card px-4 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-lg leading-snug font-medium">{title}</span>
          <span className="text-sm text-muted-foreground">{hint}</span>
        </span>
        <RiArrowRightSLine className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  )
}

export function FindStart() {
  return (
    <nav aria-label="What do you need?">
      <ul className="flex flex-col gap-3">
        {order.map((need) => (
          <NeedLink key={need} need={need} />
        ))}
      </ul>
    </nav>
  )
}
