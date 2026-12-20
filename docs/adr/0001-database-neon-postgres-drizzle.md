# 0001: Neon Postgres in Frankfurt, accessed with Drizzle

Status: Accepted, 2026-12-20

## Context

fio needs a database that costs nothing while one person uses it, keeps working for years behind a printed QR code, can grow into a multi-user product, keeps data in the EU, and is operated by one developer.

Options considered:

- **Supabase**: auth, storage and realtime bundled. The free tier pauses a project after a week of inactivity, which breaks a QR code nobody scanned for a while, and Pro starts at $25/month. Its strengths (row-level security, direct client access to tables) do not apply, because every write in fio goes through the server (see 0002).
- **Cloudflare Durable Objects or D1 only**: cheap and a good fit for one writer per site, but high lock-in and awkward for queries across sites (accounts, admin, billing later).
- **Neon Postgres**: plain Postgres, free tier with scale to zero (compute suspends after 5 minutes and wakes on the next query, no project pausing), usage-based pricing above it, EU region.

## Decision

- Postgres on **Neon**, region **AWS eu-central-1 (Frankfurt)**.
- **Drizzle** as the schema, query and migration tool (`drizzle-kit` for migrations), using Neon's serverless driver from Workers.
- Better Auth stores its tables in the same database through its Drizzle adapter (see 0005).

## Consequences

- Free while testing; costs grow with use, not in steps.
- No vendor lock-in beyond Postgres itself; `pg_dump` works.
- The first request after 5 idle minutes pays a cold start. Public share-link reads are cached at the edge (0006), so most QR scans never wake the database.
- Neon's HTTP driver does not support interactive transactions, so writes use optimistic concurrency instead of row locks (0002).
