import type { Panel, Switch } from "@workspace/core"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@workspace/ui/components/drawer"

import { SwitchInspector } from "./panel-editor-inspector"
import { PickBar } from "./panel-feeds"
import type { Feeding } from "./use-feeding"

export type DetailsProps = {
  panel: Panel | null
  sw: Switch | null
  feeding: Feeding
  dragging: boolean
  onSelect: (id: string | null) => void
  onEditBreaker: ((switchId: string) => void) | undefined
}

function Inspector({ panel, sw, dragging, ...props }: DetailsProps) {
  if (!panel || !sw) return null
  return (
    <SwitchInspector
      key={sw.id}
      {...props}
      panel={panel}
      sw={sw}
      canDrop={dragging}
    />
  )
}

export function SwitchSidebar(props: DetailsProps) {
  const { sw, onSelect } = props
  return (
    <aside
      aria-label="Switch details"
      className="sticky top-20 -m-1 max-h-[calc(100svh-6rem)] overflow-y-auto p-1"
      onPointerDownCapture={() => {
        if (sw) onSelect(sw.id)
      }}
    >
      {sw ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>{sw.code}</CardTitle>
          </CardHeader>
          <CardContent>
            <Inspector {...props} />
          </CardContent>
        </Card>
      ) : (
        <p className="rounded-3xl border border-dashed p-4 text-sm text-muted-foreground">
          Point at a switch to see what feeds it and what it feeds. Click to
          change it.
        </p>
      )}
    </aside>
  )
}

export function SwitchDrawer(props: DetailsProps) {
  const { sw, feeding, onSelect } = props
  return (
    <>
      <Drawer
        open={sw !== null && feeding.mode === null}
        onOpenChange={(open) => {
          if (!open && feeding.mode === null) onSelect(null)
        }}
      >
        <DrawerContent initialFocus="content">
          <DrawerHeader>
            <DrawerTitle>{sw?.code ?? "Switch"}</DrawerTitle>
            <DrawerDescription className="sr-only">
              Edit this switch
            </DrawerDescription>
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Inspector {...props} />
          </div>
        </DrawerContent>
      </Drawer>
      {sw && <PickBar sw={sw} feeding={feeding} />}
    </>
  )
}
