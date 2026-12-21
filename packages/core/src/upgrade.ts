import { z } from "zod"

const renamedKeys = new Map([
  ["modules", "switches"],
  ["points", "things"],
  ["units", "slots"],
  ["unitsPerRow", "slotsPerRow"],
  ["moduleId", "switchId"],
  ["moduleIds", "switchIds"],
  ["toModuleId", "toSwitchId"],
  ["pointId", "thingId"],
])

const renamedOpNouns = new Map([
  ["module", "switch"],
  ["point", "thing"],
])

const legacySite = z.looseObject({ schemaVersion: z.literal(1) })
const legacyOp = z.looseObject({ type: z.string() })

function renameEntries(record: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(record).map(([key, inner]) => [
      renamedKeys.get(key) ?? key,
      renameKeys(inner),
    ])
  )
}

function renameKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => renameKeys(item))
  return typeof value === "object" && value !== null
    ? renameEntries(value)
    : value
}

export function upgradeSite(value: unknown): unknown {
  const legacy = legacySite.safeParse(value)
  return legacy.success
    ? { ...renameEntries(legacy.data), schemaVersion: 2 }
    : value
}

export function upgradeOps(value: unknown): unknown {
  if (!Array.isArray(value)) return value
  return value.map((op) => {
    const legacy = legacyOp.safeParse(op)
    if (!legacy.success) return renameKeys(op)
    return {
      ...renameEntries(legacy.data),
      type: legacy.data.type.replace(
        /^\w+(?=\.)/u,
        (noun) => renamedOpNouns.get(noun) ?? noun
      ),
    }
  })
}
