import * as React from "react"
import {
  addModulesOp,
  duplicateModuleOp,
  expandCodes,
  moduleTypeLabels,
  moduleTypes,
  newPanel,
  type Module,
  type ModuleType,
  type Panel,
} from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@workspace/ui/components/field"
import { Kbd } from "@workspace/ui/components/kbd"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toast } from "@workspace/ui/components/toast"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiArrowUpLine,
  RiDeleteBinLine,
  RiFileCopyLine,
  RiSettings3Line,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { isMod, useMediaQuery } from "@/lib/hooks"
import { CommitInput, QuickAdd, Stepper } from "./fields"
import {
  focusModuleTile,
  moveTileFocus,
  moveTileFocusRow,
  PanelBoard,
} from "./panel-board"
import { RoomPicker } from "./room-picker"

export function usePanel(panelId: string | undefined) {
  const { site } = useEditor()
  return site.panels.find((p) => p.id === panelId) ?? site.panels[0] ?? null
}

export function PanelSwitcher({
  panel,
  onChange,
  allowAdd = true,
}: {
  panel: Panel | null
  onChange: (panelId: string) => void
  allowAdd?: boolean
}) {
  const { site, run } = useEditor()
  const add = () => {
    const created = { ...newPanel(`Panel ${site.panels.length + 1}`) }
    if (run({ type: "panel.add", panel: created })) onChange(created.id)
  }
  if (site.panels.length <= 1 && !allowAdd) return null
  return (
    <div className="flex items-center gap-2">
      {site.panels.length > 1 && (
        <Select
          items={site.panels.map((p) => ({ value: p.id, label: p.name }))}
          value={panel?.id ?? null}
          onValueChange={(v) => v && onChange(String(v))}
        >
          <SelectTrigger aria-label="Panel" className="min-w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {site.panels.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
      {allowAdd && (
        <Button variant="outline" size="sm" onClick={add}>
          <RiAddLine data-icon="inline-start" />
          {site.panels.length ? "Add panel" : "Add a panel"}
        </Button>
      )}
    </div>
  )
}

export function useModuleKeys(
  panel: Panel | null,
  onSelect: (id: string | null) => void
) {
  const { run } = useEditor()
  return React.useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, m: Module) => {
      if (!panel) return
      const rowModules = panel.modules.filter((x) => x.row === m.row)
      const index = rowModules.findIndex((x) => x.id === m.id)
      if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault()
        const next = index + (e.key === "ArrowLeft" ? -1 : 1)
        if (next < 0 || next >= rowModules.length) return
        run({
          type: "module.move",
          panelId: panel.id,
          moduleId: m.id,
          row: m.row,
          index: next,
        })
        focusModuleTile(m.id)
        return
      }
      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault()
        const row = m.row + (e.key === "ArrowUp" ? -1 : 1)
        if (row < 1) return
        run({
          type: "module.move",
          panelId: panel.id,
          moduleId: m.id,
          row,
          index: 999,
        })
        focusModuleTile(m.id)
        return
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault()
        moveTileFocus(e.currentTarget, e.key === "ArrowLeft" ? -1 : 1)
        return
      }
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault()
        moveTileFocusRow(e.currentTarget, e.key === "ArrowUp" ? -1 : 1)
        return
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault()
        moveTileFocus(e.currentTarget, index === rowModules.length - 1 ? -1 : 1)
        run(
          { type: "module.remove", panelId: panel.id, moduleIds: [m.id] },
          { undoLabel: `Deleted ${m.code}` }
        )
        onSelect(null)
        return
      }
      if (e.key.toLowerCase() === "d" && !isMod(e) && !e.altKey) {
        e.preventDefault()
        const op = duplicateModuleOp(panel, m.id)
        if (op && op.type === "module.add" && run(op)) {
          const copy = op.modules[0]
          if (!copy) return
          onSelect(copy.id)
          focusModuleTile(copy.id)
        }
      }
    },
    [panel, run, onSelect]
  )
}

export function PanelEditor({
  panelId,
  onPanelChange,
  onEditCircuit,
}: {
  panelId?: string
  onPanelChange: (panelId: string) => void
  onEditCircuit?: (moduleId: string) => void
}) {
  const { run } = useEditor()
  const panel = usePanel(panelId)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const wide = useMediaQuery("(min-width: 1024px)")
  const onKeyDown = useModuleKeys(panel, setSelectedId)

  if (!panel)
    return (
      <Card>
        <CardHeader>
          <CardTitle>No electrical panel yet</CardTitle>
        </CardHeader>
        <CardContent>
          <PanelSwitcher panel={null} onChange={onPanelChange} />
        </CardContent>
      </Card>
    )

  const selected = panel.modules.find((m) => m.id === selectedId) ?? null

  const addCodes = (row: number) => (text: string) => {
    let codes: string[]
    try {
      codes = expandCodes(text)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't read that")
      return false
    }
    const { op, skipped, added } = addModulesOp(panel, codes, { row })
    if (skipped.length)
      toast.warning(`Already on the panel: ${skipped.join(", ")}`)
    if (!op) return skipped.length === 0 ? false : true
    run(op)
    toast(
      `Added ${added.length === 1 && added[0] ? added[0].code : `${added.length} modules`}`
    )
    return true
  }

  const lastRowEmpty =
    panel.rowCount > 1 && !panel.modules.some((m) => m.row === panel.rowCount)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PanelSwitcher panel={panel} onChange={onPanelChange} />
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((v) => !v)}
        >
          <RiSettings3Line data-icon="inline-start" />
          Panel settings
        </Button>
      </div>
      {settingsOpen && (
        <PanelSettings panel={panel} onDeleted={() => setSettingsOpen(false)} />
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="flex flex-col gap-3">
          <PanelBoard
            panel={panel}
            selectedId={selectedId}
            onActivate={(m) =>
              setSelectedId((id) => (id === m.id ? null : m.id))
            }
            onTileKeyDown={onKeyDown}
            rowFooter={(row) => (
              <QuickAdd
                label={`Add modules to row ${row}`}
                placeholder={row === 1 ? "e.g. Q1 FI1 F1-F6" : "e.g. F7-F12"}
                onSubmit={addCodes(row)}
              />
            )}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() =>
                run({
                  type: "panel.update",
                  panelId: panel.id,
                  patch: { rowCount: panel.rowCount + 1 },
                })
              }
            >
              <RiAddLine data-icon="inline-start" />
              Add row
            </Button>
            {lastRowEmpty && (
              <Button
                variant="ghost"
                onClick={() =>
                  run({
                    type: "panel.update",
                    panelId: panel.id,
                    patch: { rowCount: panel.rowCount - 1 },
                  })
                }
              >
                Remove empty row {panel.rowCount}
              </Button>
            )}
          </div>
          <KeyboardHints />
        </div>

        {wide ? (
          <aside className="sticky top-20">
            {selected ? (
              <Card size="sm">
                <CardHeader>
                  <CardTitle>{selected.code}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ModuleInspector
                    panel={panel}
                    module={selected}
                    onDeleted={() => setSelectedId(null)}
                    onSelect={setSelectedId}
                    onEditCircuit={onEditCircuit}
                  />
                </CardContent>
              </Card>
            ) : (
              <p className="rounded-3xl border border-dashed p-4 text-sm text-muted-foreground">
                Select a module to change its type, rating, width or position.
              </p>
            )}
          </aside>
        ) : (
          <Drawer
            open={!!selected}
            onOpenChange={(open) => !open && setSelectedId(null)}
          >
            <DrawerContent initialFocus="content">
              <DrawerHeader>
                <DrawerTitle>{selected?.code ?? "Module"}</DrawerTitle>
                <DrawerDescription className="sr-only">
                  Edit this module
                </DrawerDescription>
              </DrawerHeader>
              <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {selected && (
                  <ModuleInspector
                    panel={panel}
                    module={selected}
                    onDeleted={() => setSelectedId(null)}
                    onSelect={setSelectedId}
                    onEditCircuit={onEditCircuit}
                  />
                )}
              </div>
            </DrawerContent>
          </Drawer>
        )}
      </div>
    </div>
  )
}

function KeyboardHints() {
  return (
    <p className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground md:flex">
      <span>
        <Kbd>←</Kbd> <Kbd>→</Kbd> move focus
      </span>
      <span>
        <Kbd>Alt</Kbd> + arrows reorder or change row
      </span>
      <span>
        <Kbd>D</Kbd> duplicate
      </span>
      <span>
        <Kbd>Del</Kbd> delete
      </span>
      <span>
        <Kbd>Ctrl</Kbd> <Kbd>Z</Kbd> undo
      </span>
    </p>
  )
}

function PanelSettings({
  panel,
  onDeleted,
}: {
  panel: Panel
  onDeleted: () => void
}) {
  const { site, run } = useEditor()
  return (
    <Card size="sm">
      <CardContent>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="panel-name">Panel name</FieldLabel>
              <CommitInput
                id="panel-name"
                value={panel.name}
                onCommit={(name) =>
                  run(
                    {
                      type: "panel.update",
                      panelId: panel.id,
                      patch: { name },
                    },
                    { merge: `panel-name:${panel.id}` }
                  )
                }
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="panel-room">Where it is</FieldLabel>
              <RoomPicker
                id="panel-room"
                value={panel.roomId}
                onChange={(roomId) =>
                  run({
                    type: "panel.update",
                    panelId: panel.id,
                    patch: { roomId },
                  })
                }
              />
            </Field>
          </div>
          <Field orientation="horizontal">
            <FieldLabel>Units per row</FieldLabel>
            <Stepper
              label="Units"
              value={panel.unitsPerRow}
              min={4}
              max={48}
              onChange={(unitsPerRow) =>
                run(
                  {
                    type: "panel.update",
                    panelId: panel.id,
                    patch: { unitsPerRow },
                  },
                  { merge: `panel-units:${panel.id}` }
                )
              }
            />
          </Field>
          {site.panels.length > 1 && (
            <Button
              variant="destructive"
              className="self-start"
              onClick={() => {
                run(
                  { type: "panel.remove", panelId: panel.id },
                  { undoLabel: `Deleted ${panel.name}` }
                )
                onDeleted()
              }}
            >
              <RiDeleteBinLine data-icon="inline-start" />
              Delete this panel
            </Button>
          )}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

const ratingChoices: Record<ModuleType, string[]> = {
  breaker: ["B6", "B10", "B13", "B16", "B20", "B32", "C16", "3×B16"],
  rcd: ["25 A 30 mA", "40 A 30 mA", "63 A 30 mA", "40 A 300 mA"],
  main: ["40 A", "63 A", "3×63 A"],
  other: ["Type 2", "Type 1+2"],
}

export function ModuleInspector({
  panel,
  module,
  onDeleted,
  onSelect,
  onEditCircuit,
}: {
  panel: Panel
  module: Module
  onDeleted: () => void
  onSelect: (id: string) => void
  onEditCircuit?: (moduleId: string) => void
}) {
  const { run } = useEditor()
  const rowModules = panel.modules.filter((m) => m.row === module.row)
  const index = rowModules.findIndex((m) => m.id === module.id)
  const rcds = panel.modules.filter((m) => m.type === "rcd")
  const update = (patch: Partial<Module>, merge?: string) =>
    run(
      { type: "module.update", panelId: panel.id, moduleId: module.id, patch },
      merge ? { merge: `${merge}:${module.id}` } : {}
    )
  const move = (row: number, at: number) =>
    run({
      type: "module.move",
      panelId: panel.id,
      moduleId: module.id,
      row,
      index: at,
    })

  return (
    <FieldGroup className="gap-5">
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
        <Field>
          <FieldLabel htmlFor="module-code">Code</FieldLabel>
          <CommitInput
            id="module-code"
            value={module.code}
            autoCapitalize="characters"
            onCommit={(code) => {
              const clash = panel.modules.some(
                (m) =>
                  m.id !== module.id &&
                  m.code.toUpperCase() === code.trim().toUpperCase()
              )
              if (!clash) update({ code: code.trim() }, "code")
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="module-label">Label</FieldLabel>
          <CommitInput
            id="module-label"
            allowEmpty
            value={module.label}
            placeholder={
              module.type === "breaker" ? "e.g. Kitchen sockets" : ""
            }
            onCommit={(label) => update({ label }, "label")}
          />
        </Field>
      </div>

      <FieldSet>
        <FieldLegend variant="label">Type</FieldLegend>
        <ToggleGroup
          variant="outline"
          spacing={0}
          deselectable={false}
          value={[module.type]}
          onValueChange={(v) => {
            const type = moduleTypes.find((t) => t === v[0])
            if (type && type !== module.type) update({ type })
          }}
          aria-label="Type"
          className="w-full"
        >
          {moduleTypes.map((t) => (
            <ToggleGroupItem key={t} value={t} className="flex-1">
              {moduleTypeLabels[t]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FieldSet>

      <Field>
        <FieldLabel htmlFor="module-rating">Rating</FieldLabel>
        <CommitInput
          id="module-rating"
          allowEmpty
          value={module.rating}
          onCommit={(rating) => update({ rating }, "rating")}
        />
        <div className="flex flex-wrap gap-1.5">
          {ratingChoices[module.type].map((r) => (
            <Button
              key={r}
              size="xs"
              variant={module.rating === r ? "default" : "secondary"}
              onClick={() => update({ rating: r })}
            >
              {r}
            </Button>
          ))}
        </div>
      </Field>

      {(module.type === "breaker" || module.type === "other") && (
        <Field>
          <FieldLabel>Behind RCD</FieldLabel>
          <Select
            items={[
              { value: "none", label: "No RCD" },
              ...rcds.map((r) => ({
                value: r.id,
                label: `${r.code}${r.label ? ` · ${r.label}` : ""}`,
              })),
            ]}
            value={module.rcdId ?? "none"}
            onValueChange={(v) =>
              update({ rcdId: !v || v === "none" ? null : String(v) })
            }
          >
            <SelectTrigger aria-label="Behind RCD" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="none">No RCD</SelectItem>
                {rcds.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.code}
                    {r.label ? ` · ${r.label}` : ""}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {rcds.length === 0 && (
            <FieldDescription>
              Add an RCD like FI1 to the panel first.
            </FieldDescription>
          )}
        </Field>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel>Width</FieldLabel>
          <Stepper
            label="Units"
            value={module.units}
            min={1}
            max={12}
            onChange={(units) => update({ units }, "units")}
          />
        </Field>
        <Field>
          <FieldLabel>Position</FieldLabel>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label="Move left"
              disabled={index <= 0}
              onClick={() => move(module.row, index - 1)}
            >
              <RiArrowLeftLine />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Move right"
              disabled={index >= rowModules.length - 1}
              onClick={() => move(module.row, index + 1)}
            >
              <RiArrowRightLine />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Move up a row"
              disabled={module.row <= 1}
              onClick={() => move(module.row - 1, 999)}
            >
              <RiArrowUpLine />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Move down a row"
              onClick={() => move(module.row + 1, 999)}
            >
              <RiArrowDownLine />
            </Button>
          </div>
        </Field>
      </div>

      {module.type === "breaker" && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2">
          <span className="text-sm">
            Feeds <Badge variant="secondary">{module.points.length}</Badge>{" "}
            {module.points.length === 1 ? "thing" : "things"}
          </span>
          {onEditCircuit && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onEditCircuit(module.id)}
            >
              Edit circuit
            </Button>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => {
            const op = duplicateModuleOp(panel, module.id)
            if (op && op.type === "module.add" && run(op))
              onSelect(op.modules[0]?.id ?? module.id)
          }}
        >
          <RiFileCopyLine data-icon="inline-start" />
          Duplicate
        </Button>
        <Button
          variant="destructive"
          className="flex-1"
          onClick={() => {
            run(
              {
                type: "module.remove",
                panelId: panel.id,
                moduleIds: [module.id],
              },
              { undoLabel: `Deleted ${module.code}` }
            )
            onDeleted()
          }}
        >
          <RiDeleteBinLine data-icon="inline-start" />
          Delete
        </Button>
      </div>
    </FieldGroup>
  )
}
