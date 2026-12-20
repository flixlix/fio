# 0007: Offline via cached snapshots and a queue of ops

Status: Accepted, 2026-12-20

## Context

The panel is often in a basement with no signal. Someone scanning the QR code for the first time there cannot load anything, whatever we build; their fallback is the printed table on the panel. Offline matters for people who opened the site before: owners, editors and returning visitors. Editors rarely edit the same site at the same time. A sync engine (PowerSync, about $49/month on Pro, plus local SQLite schemas and sync rules on every client) was considered and rejected as more than this data needs.

## Decision

- **Reading offline**: clients cache the latest snapshot of each site they opened. On the web, a service worker keeps the share-link page and its data; iOS stores snapshots locally.
- **Editing offline**: native clients queue ops locally with a `clientMutationId` and send them through `applyOps` when back online (0002). Ops are applied to the latest server version; the last write wins per entity, and the user is told when an op no longer applies.
- The web editor sends `diffSites(lastSynced, current)` as ops, keeping its snapshot-based undo.
- No realtime channel for now: clients refetch on focus, and the version check prevents silent overwrites.

## Consequences

- No sync service to pay for or operate.
- iOS needs a Swift port of `applyOps` for offline editing, tested against `packages/core/fixtures/apply-ops.json`. The current iOS app is read-only, so this can wait.
- If simultaneous editing becomes common, a Durable Object per site can add realtime in front of Postgres later.
- The printed table must be complete enough to work without the app.
