# 0003: TanStack Start on Cloudflare Workers

Status: Accepted, 2026-12-20

## Context

`apps/web` is TanStack Start. Hosting should be free at hobby scale, cheap at growth, close to users across Europe, and able to cache public pages at the edge. Cloudflare documents TanStack Start on Workers through the Cloudflare Vite plugin, and TanStack lists Cloudflare as an official hosting partner. Vercel was the earlier assumption, from when the app was planned on Next.js.

## Decision

- Deploy `apps/web`, including its server functions and the REST API (0004), to **Cloudflare Workers** using `@cloudflare/vite-plugin` and Wrangler.
- Use Cloudflare's edge cache for public share-link reads (0006).
- Use R2 for backups (0009), and Cron Triggers and Queues for background work (0009).

## Consequences

- Free plan at the start (100k requests per day); the Workers paid plan at $5/month when that is outgrown.
- The database is the only stateful dependency outside Cloudflare, so moving hosts later means moving the Worker code, not the data.
- Code must run in the Workers runtime (no long-running Node processes); Node APIs only through `nodejs_compat`.
