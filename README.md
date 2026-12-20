# fio

A map of the home electrical panel and network cabinet: what each breaker feeds and where each patch port leads.

## Development

```sh
pnpm install
pnpm dev
```

`pnpm dev` serves `apps/web` on http://localhost:3000 inside workerd, the Cloudflare Workers runtime, through the Cloudflare Vite plugin. Bindings run locally through Miniflare, so no Cloudflare account is needed.

- Worker configuration: `apps/web/cloudflare.config.ts` (name, compatibility date, bindings, cron and queue triggers). The Vite plugin reads this file; it replaces `wrangler.jsonc`.
- Worker entry: `apps/web/src/server.ts` exports `fetch`, `scheduled` and `queue`.
- Run the nightly cron locally: `curl "http://localhost:3000/cdn-cgi/local/scheduled?cron=17+3+*+*+*"`.
- Preview a production build in workerd: `pnpm --filter web build && pnpm --filter web preview`.

| Binding           | Type                                      | Purpose              |
| ----------------- | ----------------------------------------- | -------------------- |
| `BACKUPS`         | R2 bucket `fio-backups` (EU jurisdiction) | Nightly site backups |
| `EMAIL_QUEUE`     | Queue `fio-email` (producer and consumer) | Outgoing email       |
| cron `17 3 * * *` | Scheduled trigger                         | Nightly jobs         |

Nothing is deployed yet.
