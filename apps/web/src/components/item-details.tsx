import type { SiteItem } from "@workspace/core"
import type { ElementType } from "react"

import { Answer } from "@/components/answer"
import { ItemActions } from "@/components/item-actions"
import { PortAnswer } from "@/components/port-answer"
import { useOnDrawingPage } from "@/lib/drawing-page"

export function ItemDetails({
  item,
  things,
  title = "h2",
}: {
  item: SiteItem
  things: readonly string[]
  title?: ElementType
}) {
  const onPage = useOnDrawingPage(item)
  return (
    <div className="flex flex-col gap-6">
      {item.type === "sw" ? (
        <Answer sw={item.sw} things={things} title={title} drawing={!onPage} />
      ) : (
        <PortAnswer item={item} title={title} drawing={!onPage} />
      )}
      <ItemActions item={item} />
    </div>
  )
}
