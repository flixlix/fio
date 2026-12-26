# Architecture decision records

Short records of the backend decisions for fio. Each one states the context, the decision and its consequences. To change a decision, add a new record that supersedes the old one instead of editing it.

| ADR                                            | Decision                                                | Status                    |
| ---------------------------------------------- | ------------------------------------------------------- | ------------------------- |
| [0001](0001-database-neon-postgres-drizzle.md) | Neon Postgres in Frankfurt, accessed with Drizzle       | Accepted                  |
| [0002](0002-site-document-and-op-log.md)       | A site is one JSON document with an append-only op log  | Accepted                  |
| [0003](0003-hosting-cloudflare-workers.md)     | TanStack Start on Cloudflare Workers                    | Accepted                  |
| [0004](0004-api-rest-openapi.md)               | REST with OpenAPI generated from the core zod schemas   | Accepted                  |
| [0005](0005-auth-better-auth.md)               | Better Auth with passkeys, magic link, Apple and Google | Accepted                  |
| [0006](0006-share-links.md)                    | Named, revocable share links with two visibility levels | Accepted                  |
| [0007](0007-offline-and-sync.md)               | Offline via cached snapshots and a queue of ops         | Accepted                  |
| [0008](0008-pdf-generation.md)                 | Printable labels with react-pdf                         | Accepted, pending a spike |
| [0009](0009-jobs-observability-backups.md)     | Jobs, observability and backups to R2                   | Accepted                  |
| [0010](0010-out-of-scope-for-v1.md)            | AI, photos, payments, realtime and CRM are out of v1    | Accepted                  |
| [0011](0011-glossary-names-in-code.md)         | Code and stored documents use the glossary names        | Accepted                  |
| [0012](0012-any-switch-can-feed-any-other.md)  | Any switch can feed any other, its type is a label      | Accepted                  |
| [0013](0013-versions-keep-the-document.md)     | Every version keeps the whole site document             | Accepted                  |
| [0014](0014-home-in-addresses.md)              | Web addresses say home, stored ids keep `site_`         | Accepted                  |

Records 0001 to 0010 were accepted on 2026-12-20, 0011 on 2026-12-21, and 0012 to 0014 on 2026-12-26.
