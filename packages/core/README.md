# @workspace/core

Domain model and data access for fio. No UI and no backend.

## Model

A `Site` is one document that holds everything about a home:

- `floors[]` → `rooms[]`, each with a stable `id`
- `panels[]`: an electrical panel with `rowCount`, `unitsPerRow` and `modules[]`
  - `module`: `code` (F1, FI1, Q1), `type` (`breaker` | `rcd` | `main` | `other`), `rating`, `label`, `row`, `units`, `rcdId` (the upstream RCD in the same panel) and `points[]`
  - `point`: `name`, `kind` (`light` | `socket` | `appliance`), `roomId`
  - Module order within a row is array order; `layoutPanel()` derives DIN slots from `units`
- `cabinets[]`: a network cabinet with `portCount` and sparse `ports[]` (`n`, `roomId`, `jack`, `device`, `poe`)

Schemas are zod (`siteSchema` and friends); types are inferred from them.

## Editing

Every change is a serializable `Op` applied with `applyOps(site, ops)`, which returns a new site and throws `OpError` on bad references. The editor, undo history and AI proposals all use ops. Builders in `actions.ts` create ops with fresh ids (`addModulesOp`, `duplicateModuleOp`, `newSite`, …). `expandCodes("F1-F20, FI1 FI2")` handles bulk entry.

## Reading

`layoutPanel`, `roomIndex`, `listPoints`, `listPorts`, `breakersUnder`, `siteIssues` and `siteStats` in `derive.ts`.

## Storage

`SiteRepository` with `createMemoryRepository()` and `createLocalStorageRepository()`. `createSeedSite()` returns a realistic example: 3 floors, 14 rooms, a main switch, surge protection, 2 RCDs, 19 breakers and 14 of 24 patch ports in use.

## Import and export

`exportSite(site)` writes `{ "format": "fio.site", "site": … }`. `importSite(text)` reads that, a bare site, or the prototype's `{ site, modules, ports }` export.

## AI

`AiEditor.propose({ site, text })` returns `{ ops, changes, notes }` for the user to review before applying. `createMockAiEditor()` is a rule-based stand-in that understands sentences like "F7 is the kitchen sockets and the dishwasher, behind FI1" or "Port 3 living room ceiling, PoE access point".
