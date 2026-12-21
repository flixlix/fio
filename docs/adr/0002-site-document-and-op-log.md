# 0002: A site is one JSON document with an append-only op log

Status: Accepted, 2026-12-20

## Context

`packages/core` models a whole home as one zod-validated `Site` document (floors and rooms, panels with switches and things, cabinets with ports) and expresses every change as a serializable `Op` applied by the pure function `applyOps(site, ops)`. A site is small, typically under 100 KB, and no query needs to look inside many sites at once. We want full change history, undo of any change (including future AI edits), and offline edits that can be replayed on the server.

A normalized relational schema for switches, things and ports was considered and rejected: it would duplicate what `derive.ts` already computes in memory and complicate sync.

## Decision

Tables (names indicative):

- `sites`: `id`, `doc jsonb`, `version int`, `updated_at`.
- `site_ops`: append-only; `site_id`, `version`, `ops jsonb`, `actor_id`, `source` (`editor` | `import` | later `ai`), `client_mutation_id`, `created_at`.
- `site_members`, `share_links` and the auth tables (0005, 0006).

Writes go through `SiteRepository.applyOps(siteId, { baseVersion, ops, clientMutationId })`:

1. Read `doc` and `version`.
2. Run core's `applyOps` on the server and validate the result with `siteSchema`.
3. In one batch: `UPDATE sites SET doc = ?, version = version + 1 WHERE id = ? AND version = ?` and insert the `site_ops` row.
4. If no row was updated, another write landed in between: re-read and retry.

Ops are applied to the latest version even when `baseVersion` is older. A conflict is returned only when an op throws `OpError` on the current document (for example, it references a deleted switch). A repeated `clientMutationId` returns the current site without applying again. `save(site)` stays for creating and importing sites.

## Consequences

- History, audit and undo come from `site_ops`; snapshots at any version can be rebuilt by replaying ops.
- The server and the web client run the same `applyOps`, so behaviour cannot drift between them. A native client that edits offline needs a port checked against `packages/core/fixtures/apply-ops.json`.
- Last writer wins per entity, because ops address entities by id.
- Storage is small: about 50 KB per site plus its ops.
- Queries inside a site's content (search, "which breaker feeds X") happen in application code, not SQL.
