import type * as React from "react"

export function hasContent(node: React.ReactNode = false): boolean {
  return node !== null && node !== false && node !== true && node !== ""
}
