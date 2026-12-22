# 0011: Code and stored documents use the glossary names

Status: Accepted, 2026-12-21

## Context

[GLOSSARY.md](../../GLOSSARY.md) names the domain the way people say it: a **Switch** sits in a **Row**, a **Breaker** feeds **Things**, and a **Row** holds **Slots**. Code, stored documents and UI copy should say the same words, so nothing needs translating between a screen, a test and a conversation.

## Decision

- Types, functions, files, op types, document keys, ids and UI copy use the glossary words, and only those.
- `switch` is a keyword in TypeScript and Swift, so a single **Switch** in a variable, property or argument is `sw`. Plurals and compounds use the full word: `switches`, `switchId`, `SwitchType`. The editor's URL parameter is `switch`.
- Ops on a panel's contents are `switch.add`, `switch.update`, `switch.remove`, `switch.move`, `thing.add`, `thing.update`, `thing.remove` and `thing.move`.
- New ids start with `sw_` for a **Switch** and `thing_` for a **Thing**.
- New words go into GLOSSARY.md first, then into code.
- One exception since 2026-12-22: people read "home" where the code says **Site**, because test users took "site" for a website. Code, stored documents, the API and links keep `site`, since fio is live and renaming them would need a migration.

## Consequences

- The document stays at `schemaVersion: 1`. No site was stored under other names, so there is nothing to upgrade.
- Renaming a domain word later means a schema version and a migration, so the glossary is settled before launch.
