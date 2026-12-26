import { RiArrowRightSLine } from "@remixicon/react"
import type { PanelSwitch, ThingView } from "@workspace/core"
import { useMemo } from "react"

import { CodeBadge } from "@/components/code-badge"
import type { CodeTone } from "@/components/code-tone"
import { ItemLink } from "@/components/item-link"
import { KindIcon } from "@/components/kind-icon"
import { LIST_ROW } from "@/components/list-row"

function RowText({ title, detail }: { title: string; detail: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="line-clamp-2">{title}</span>
      {detail !== "" && (
        <span className="text-sm text-muted-foreground">{detail}</span>
      )}
    </span>
  )
}

export function Chevron() {
  return (
    <RiArrowRightSLine
      aria-hidden
      className="size-5 shrink-0 text-muted-foreground"
    />
  )
}

export function ThingRow({
  sw,
  thing,
  shortName = "",
}: {
  sw: PanelSwitch
  thing: ThingView
  shortName?: string
}) {
  const things = useMemo(() => [thing.id], [thing.id])
  return (
    <li>
      <ItemLink itemKey={sw.key} things={things} className={LIST_ROW}>
        <KindIcon
          kind={thing.kind}
          className="size-5 shrink-0 text-muted-foreground"
        />
        <span className="min-w-0 flex-1 truncate">
          {shortName || thing.name}
        </span>
        {shortName === "" && (
          <span className="text-sm font-medium text-muted-foreground tabular-nums">
            {sw.code}
          </span>
        )}
        <Chevron />
      </ItemLink>
    </li>
  )
}

export function ItemRow({
  itemKey,
  code,
  tone,
  title,
  detail = "",
  things,
  current = false,
}: {
  itemKey: string
  code: string
  tone: CodeTone
  title: string
  detail?: string
  things?: readonly string[]
  current?: boolean
}) {
  return (
    <li>
      <ItemLink
        itemKey={itemKey}
        {...(things ? { things } : {})}
        aria-current={current}
        className={LIST_ROW}
      >
        <CodeBadge code={code} tone={tone} size="sm" />
        <RowText title={title} detail={detail} />
        <Chevron />
      </ItemLink>
    </li>
  )
}
