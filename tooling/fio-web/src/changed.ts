import { flows } from "./flows"
import { sh } from "./app"

type Rule = { pattern: RegExp; flows: readonly string[] | "all" }

const viewerFlows = ["viewer", "find-breaker", "crawl"]

const rules: readonly Rule[] = [
  { pattern: /^packages\/(?:ui|core|brand)\//u, flows: "all" },
  {
    pattern: /^apps\/web\/(?:package\.json|vite\.config\.ts|public\/)/u,
    flows: "all",
  },
  {
    pattern: /^apps\/web\/src\/(?:styles\/|router\.tsx|routes\/__root\.tsx)/u,
    flows: "all",
  },
  { pattern: /^pnpm-lock\.yaml$/u, flows: "all" },
  {
    pattern: /^apps\/web\/src\/routes\/index\.tsx$/u,
    flows: ["home", "manage-sites", "crawl"],
  },
  {
    pattern:
      /^apps\/web\/src\/(?:components\/(?:home-|site-actions-menu|site-remove-dialog)|data\/home-sites|lib\/site-actions)/u,
    flows: ["home", "manage-sites"],
  },
  { pattern: /^apps\/web\/src\/routes\/setup\//u, flows: ["setup"] },
  {
    pattern:
      /^apps\/web\/src\/(?:routes\/(?:privacy|legal|terms)\.tsx|components\/legal-page|lib\/legal)/u,
    flows: ["legal", "home"],
  },
  { pattern: /^apps\/web\/src\/routes\/account\.tsx$/u, flows: ["legal"] },
  {
    pattern:
      /^apps\/web\/src\/(?:lib\/(?:share-links|home-link)|components\/editor\/(?:share-card|stop-sharing-button|sign-in-to-share-card|labels-card|print-choices|print-drawings|row-width-field|data-card))/u,
    flows: ["labels", "share-link", "label-link"],
  },
  {
    pattern:
      /^apps\/web\/src\/components\/editor\/(?:settings-dialog|backup-settings|remove-home)\.tsx$/u,
    flows: ["edit-rooms", "backup"],
  },
  { pattern: /^packages\/illustrations\//u, flows: ["home"] },
  { pattern: /^packages\/print\//u, flows: ["labels", "setup"] },
  { pattern: /^apps\/web\/src\/lib\/labels\.ts$/u, flows: ["labels"] },
  {
    pattern:
      /^apps\/web\/src\/(?:routes\/sign-in|components\/(?:sign-in-form|social-buttons|account-bar)|lib\/(?:use-sign-in|sign-in-methods|auth-client))/u,
    flows: ["home", "sign-in", "synced"],
  },
  {
    pattern: /^apps\/web\/src\/(?:server\/|server\.ts|lib\/repository)/u,
    flows: "all",
  },
  { pattern: /^packages\/(?:api|auth|client|db)\//u, flows: "all" },
  {
    pattern:
      /^apps\/web\/src\/(?:routes\/edit\/|components\/editor\/|lib\/editor)/u,
    flows: ["edit-panel", "edit-rooms", "labels"],
  },
  {
    pattern:
      /^apps\/web\/src\/(?:components\/(?:command-palette|find-results)|lib\/search-params)/u,
    flows: ["find-breaker"],
  },
  {
    pattern: /^apps\/web\/src\/routes\/s\.\$siteId\.tsx$/u,
    flows: [...viewerFlows, "example-home", "synced", "share-link"],
  },
  {
    pattern:
      /^apps\/web\/src\/(?:routes\/s\.\$siteId\.panel|components\/panel-page\/|lib\/panel-)/u,
    flows: [...viewerFlows, "panel-list", "edit-panel", "edit-labels"],
  },
  { pattern: /^apps\/web\/src\/routes\/s\./u, flows: viewerFlows },
  { pattern: /^apps\/web\/src\//u, flows: "all" },
]

export type ChangeMap = {
  files: string[]
  flows: string[]
  reasons: Record<string, string[]>
}

function flowsFor(file: string) {
  const rule = rules.find((r) => r.pattern.test(file))
  if (!rule) return []
  return rule.flows === "all" ? flows.map((f) => f.name) : [...rule.flows]
}

export function mapChanges(files: readonly string[]): ChangeMap {
  const reasons: Record<string, string[]> = {}
  for (const file of files) {
    for (const flow of flowsFor(file)) {
      reasons[flow] = [...(reasons[flow] ?? []), file]
    }
  }
  return {
    files: [...files],
    flows: flows.map((f) => f.name).filter((name) => name in reasons),
    reasons,
  }
}

export async function changedFiles(root: string, base: string) {
  const committed = await sh(root, "git", [
    "diff",
    "--name-only",
    `${base}...HEAD`,
  ])
  const working = await sh(root, "git", ["diff", "--name-only", "HEAD"])
  const untracked = await sh(root, "git", [
    "ls-files",
    "--others",
    "--exclude-standard",
  ])
  return [
    ...new Set([committed, working, untracked].join("\n").split("\n")),
  ].filter((f) => f !== "")
}
