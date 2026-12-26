import type { PanelSwitch } from "@workspace/core"
import type { ElementType } from "react"

import { Answer } from "@/components/answer"
import { ItemActions } from "@/components/item-actions"
import { useOnDrawingPage } from "@/lib/drawing-page"

export function ItemDetails({
  item,
  things,
  title = "h2",
}: {
  item: PanelSwitch
  things: readonly string[]
  title?: ElementType
}) {
  const onPage = useOnDrawingPage()
  return (
    <div className="flex flex-col gap-6">
      <Answer sw={item} things={things} title={title} drawing={!onPage} />
      <ItemActions item={item} />
    </div>
  )
}
