import type { Op } from "./op-types"
import { limits } from "./schema"
import type { Site, Switch } from "./schema"
import { saysEmpty } from "./unmapped"

export type LabelEdits = Readonly<Record<string, string>>

type Labelled = Pick<Switch, "id" | "label">

function typedLabel(edits: LabelEdits, sw: Labelled) {
  const label = (edits[sw.id] ?? sw.label).replaceAll(/\s+/gu, " ").trim()
  return label.slice(0, limits.text).trimEnd()
}

export function isLabelChanged(edits: LabelEdits, sw: Labelled): boolean {
  return sw.id in edits && typedLabel(edits, sw) !== sw.label
}

function canTranslate(edits: LabelEdits, sw: Labelled) {
  return !saysEmpty(sw.label) || isLabelChanged(edits, sw)
}

function switchesOf(site: Site) {
  return site.panels.flatMap((panel) => panel.switches)
}

export function labelOps(site: Site, edits: LabelEdits): Op[] {
  return site.panels.flatMap((panel) =>
    panel.switches
      .filter((sw) => isLabelChanged(edits, sw))
      .map((sw) => ({
        type: "switch.update" as const,
        panelId: panel.id,
        switchId: sw.id,
        patch: { label: typedLabel(edits, sw) },
      }))
  )
}

export function capitalizeLabels(site: Site, edits: LabelEdits): LabelEdits {
  const next = { ...edits }
  for (const sw of switchesOf(site)) {
    const [first = "", ...rest] = typedLabel(edits, sw)
    const label = `${first.toUpperCase()}${rest.join("")}`
    if (label !== typedLabel(edits, sw)) next[sw.id] = label
  }
  return next
}

export function labelsToTranslate(site: Site, edits: LabelEdits): string[] {
  const labels = switchesOf(site)
    .filter((sw) => canTranslate(edits, sw))
    .map((sw) => typedLabel(edits, sw))
  return [...new Set(labels)].filter((label) => label !== "")
}

export function translateLabels(
  site: Site,
  edits: LabelEdits,
  translations: ReadonlyMap<string, string>
): LabelEdits {
  const next = { ...edits }
  for (const sw of switchesOf(site)) {
    const label = translations.get(typedLabel(edits, sw)) ?? ""
    if (label !== "" && canTranslate(edits, sw)) next[sw.id] = label
  }
  return next
}
