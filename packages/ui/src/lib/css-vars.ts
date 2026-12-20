import type * as React from "react"

export function cssVars(
  vars: Record<`--${string}`, string | number>
): React.CSSProperties {
  return { ...vars }
}
