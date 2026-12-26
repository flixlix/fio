import type { Page } from "playwright-core"

export const viewports = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1280, height: 800 },
} as const

export type ViewportName = keyof typeof viewports
type Theme = "light" | "dark"
export type Variant = { viewport: ViewportName; theme: Theme }

export type Findings = {
  console: string[]
  requests: string[]
  overflow: string[]
  layoutShift: number
  a11y: string[]
  links: string[]
}

export type Shot = {
  id: string
  flow: string
  screen: string
  variant: Variant
  path: string
  file: string
  findings: Findings
}

export type FlowFailure = { flow: string; variant: Variant; error: string }

export type SideResult = {
  label: string
  url: string
  shots: Shot[]
  failures: FlowFailure[]
}

export type FlowContext = {
  page: Page
  capture: (screen: string) => Promise<void>
  visit: (path: string) => Promise<void>
}

export type Flow = {
  name: string
  summary: string
  variants: "all" | "phone-light" | "desktop"
  needsDb?: boolean
  signedIn?: boolean
  run: (context: FlowContext) => Promise<void>
}

export function variantName(variant: Variant) {
  return `${variant.viewport}-${variant.theme}`
}
