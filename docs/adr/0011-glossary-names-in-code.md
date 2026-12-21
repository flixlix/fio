# 0011: Code and stored documents use the glossary names

Status: Accepted, 2026-12-21

## Context

[GLOSSARY.md](../../GLOSSARY.md) names the domain the way people say it: a **Switch** sits in a **Row**, a **Breaker** feeds **Things**, and a **Row** holds **Slots**. The code still said module, point, units and circuit, so every screen, test and conversation needed a translation. fio has not launched, so the stored document can still change.

## Decision

- Types, functions, files, op types and UI copy use the glossary words: `Module` → `Switch`, `Point` → `Thing`, `units` → `slots`, `unitsPerRow` → `slotsPerRow`, and circuit → breaker.
- `switch` is a keyword in TypeScript and Swift, so a single **Switch** in a variable, property or argument is `sw`. Plurals and compounds use the full word: `switches`, `switchId`, `SwitchType`.
- Ops are `switch.add`, `switch.update`, `switch.remove`, `switch.move`, `thing.add`, `thing.update`, `thing.remove` and `thing.move`, with `switchId`, `switchIds`, `toSwitchId` and `thingId`.
- The site document moves to `schemaVersion: 2`. `parseSite` (TypeScript) and `SiteFile.import` (Swift) upgrade a version 1 document by renaming its keys: `modules` → `switches`, `points` → `things`, `units` → `slots`, `unitsPerRow` → `slotsPerRow`.
- `upgradeOps` renames version 1 ops the same way. The op history API and the web client's offline queue run it on what they read.
- Ids stay as they are. They are opaque, so `mod_…` and `pt_…` ids keep working and new ones keep the same prefixes.
- The prototype import format keeps its own keys (`modules`, `units`, `points`), because files in that format already exist.

## Consequences

- Rows in `sites.doc` and `site_ops.ops` written before this change are upgraded when read. No SQL migration is needed.
- A client older than this change cannot read a version 2 document. Before launch this only affects development builds.
- New words go into GLOSSARY.md first, then into code.
