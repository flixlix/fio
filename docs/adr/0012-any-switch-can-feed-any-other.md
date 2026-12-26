# 0012: Any switch can feed any other

Status: Accepted, 2026-12-26

## Context

fio treated an **RCD** as a special **Switch**: only an RCD could stand above **Breakers**, only in the same **Panel**, and every answer explained RCDs. Test users didn't know the word, and real homes have breakers that feed other panels, contactors and timers that cut a group, and main switches fed by another panel.

## Decision

- Any **Switch** can feed any other, in any **Panel**. A **Switch** has at most one feeder and can feed many. Only the person says what feeds what; the type never limits it.
- The type is an optional label: RCD, Main switch or Other. `breaker` is stored for a **Switch** without one.
- A **Switch** never feeds itself through a chain. `applyOps` refuses it. `feedOps`, which the apps use, first moves the feeder up to where the other **Switch** was fed from, so connecting always works.
- When nothing is recorded, the way to lost power ends at the panel's **Main switch**.
- The stored key stays `rcdId` and the op stays `rcd.assign`. They now mean "the switch that feeds this one". fio is live and older iPhone builds save whole homes, so a new key would lose links.

## Consequences

- No migration. Homes saved with RCD groups read as "FI1 feeds F1 to F7".
- An older app shows links it doesn't know as no RCD, but keeps them when it saves.
- `rcdId` is the one name that differs from [0011](0011-glossary-names-in-code.md). Rename it with the next schema version.
