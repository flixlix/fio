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

const renamedOpPrefixes = new Map([
  ["module.", "switch."],
  ["point.", "thing."],
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function renameKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => renameKeys(item))
  if (!isRecord(value)) return value
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      renamedKeys.get(key) ?? key,
      renameKeys(inner),
    ])
  )
}

function renameOpType(type: unknown): unknown {
  if (typeof type !== "string") return type
  for (const [from, to] of renamedOpPrefixes) {
    if (type.startsWith(from)) return `${to}${type.slice(from.length)}`
  }
  return type
}

export function upgradeSite(value: unknown): unknown {
  if (!isRecord(value) || value["schemaVersion"] !== 1) return value
  const renamed = renameKeys(value)
  return isRecord(renamed) ? { ...renamed, schemaVersion: 2 } : renamed
}

export function upgradeOps(value: unknown): unknown {
  if (!Array.isArray(value)) return value
  return value.map((op) => {
    const renamed = renameKeys(op)
    if (!isRecord(renamed)) return renamed
    renamed["type"] = renameOpType(renamed["type"])
    return renamed
  })
}
