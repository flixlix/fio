# @workspace/core

Domain model and data access for fio. No UI and no backend.

## Model

A `Site` is one document that holds everything about a home:

- `floors[]` → `rooms[]`, each with a stable `id`
- `panels[]`: an electrical panel with `rowCount`, `slotsPerRow` and `switches[]`
  - `switch`: `code` (F1, FI1, Q1), `type` (`breaker` | `rcd` | `main` | `other`), `rating`, `label`, `row`, `slots`, `rcdId` (the switch that feeds this one, of any type and in any panel; see [ADR 0012](../../docs/adr/0012-any-switch-can-feed-any-other.md)) and `things[]`
  - `thing`: `name`, `kind` (`light` | `socket` | `appliance`), `roomId`
  - Switch order within a row is array order; `layoutPanel()` derives DIN slots from `slots`
- `cabinets[]`: a network cabinet with `portCount` and sparse `ports[]` (`n`, `roomId`, `jack`, `device`, `poe`)
- `electricianPhone`: optional, left out of public share links

Schemas are zod (`siteSchema` and friends); types are inferred from them.

## Editing

Every change is a serializable `Op` applied with `applyOps(site, ops)`. `opSchema` / `opsSchema` validate ops from untrusted clients. Each op type has its handler in `ops-site.ts`, `ops-panel.ts` or `ops-things.ts`;, which returns a new site and throws `OpError` on bad references. The editor, undo history and AI proposals all use ops. Builders in `actions.ts` create ops with fresh ids (`addSwitchesOp`, `duplicateSwitchOp`, `newSite`, …). `siteWithOneThing` starts a home from one counted switch. `expandCodes("F1-F20, FI1 FI2")` handles bulk entry.

## Reading

`layoutPanel`, `roomIndex` and `siteStats` in `derive.ts`; `siteIssues` in `issues.ts`.

## Storage

`SiteRepository` with `createMemoryRepository()` and `createLocalStorageRepository()` (in `stores.ts`). A site carries a `version` that the repository bumps on every write. `save(site)` is for creating and importing; edits go through `applyOps(siteId, { baseVersion, ops, clientMutationId })`, which applies the ops to the latest version (so non-conflicting edits from an older base still land), ignores a `clientMutationId` it has already seen, and returns `{ conflict }` with the current site when an op no longer fits. Network implementations live outside this package. `createSeedSite()` (data in `src/seed.json`) returns a realistic example: 3 floors, 14 rooms, a main switch, surge protection, 2 RCDs, 19 breakers and 14 of 24 patch ports in use.

## Fixtures for other platforms

`fixtures/apply-ops.json` holds a base site and one case per op type, each with its ops and either the expected site or the expected error. Native ports of `applyOps` can test against it. The inputs live in `src/apply-ops-cases.json`; after changing them or `applyOps`, regenerate the expectations with `pnpm --filter @workspace/core exec vp test run -u` and review the diff.

## Import and export

`exportSite(site)` writes `{ "format": "fio.site", "site": … }`. `importSite(text)` reads that, a bare site or a bare site.

## AI

`AiEditor.propose({ site, text })` returns `{ ops, changes, notes }` for the user to review before applying. `createMockAiEditor()` is a rule-based stand-in that understands sentences like "F7 is the kitchen sockets and the dishwasher, behind FI1" or "Port 3 living room ceiling, PoE access point".
