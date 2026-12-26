# fio

A map of the home electrical panel: what each breaker feeds.

## Development

```sh
pnpm install
cp apps/web/.dev.vars.example apps/web/.dev.vars
pnpm dev:db
pnpm dev
```

`pnpm dev:db` starts a local Postgres server backed by PGlite on port 54329 (data in `packages/db/.data`) and applies the migrations, so no Neon account is needed. `/api/health` reports whether the Worker reaches the database.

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

| `DATABASE_URL` | Secret | Postgres connection string; locally from `apps/web/.dev.vars` |
| `BETTER_AUTH_SECRET` | Secret | Signs sessions; at least 32 characters (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | Secret | Public base URL, for example `http://localhost:3000` |
| `AUTH_EMAIL_PASSWORD` | Secret | `true` turns on email and password sign-up (for local testing) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Secrets | Turn on Google sign-in when both are set; the ID is the web client ID, then a comma and the iOS client ID for the iPhone app |
| `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `APPLE_APP_BUNDLE_ID` | Secrets | Sign in with Apple: the Services ID, the contents of the `.p8` key, and `app.fio.Fio` for the iPhone app |
| `APPLE_TEAM_ID`, `APPLE_KEY_ID` | `bindings.text("…")` in `cloudflare.config.ts` | Not secret, and not added yet: Sign in with Apple stays off without them. fio signs its own client secret with the key, so nothing expires |

| `RESEND_API_KEY`, `EMAIL_FROM` | Secrets | Send queued email through Resend; without a key, queued email is dropped (use `AUTH_EMAIL_PASSWORD=true` locally) |
| `ANTHROPIC_API_KEY` | Secret | Read panel photos and translate labels with Claude; off when unset. Set a monthly spending limit in the Claude Console |
| `SENTRY_DSN` | Secret | Report Worker errors to Sentry; off when unset |

## Deploy

Production runs at https://fio.how: the domain is registered at Vercel, its DNS is the Cloudflare zone `fio.how`, and the Workers serve it as custom domains declared in `cloudflare.config.ts`. The database is the Neon project `fio` in Frankfurt.

| Event          | Workflow                           | What runs                                                                                                    |
| -------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Pull request   | `ci.yml`                           | `pnpm check` and `pnpm test`                                                                                 |
| Pull request   | `preview.yml`                      | A Neon branch `pr-<N>`, migrated, and a preview version with a comment; skipped when only `apps/ios` changes |
| PR closed      | `preview-cleanup.yml`              | Delete the Neon branch `pr-<N>`                                                                              |
| Push to `main` | `deploy.yml`, which calls `ci.yml` | `pnpm check` and `pnpm test`; migrate production Neon; `cf deploy` landing and app; check `/api/health`      |

- Previews upload to a separate Worker, `fio-preview`, so a production deploy never inherits a preview's secrets. `FIO_DEPLOY_TARGET=preview` switches `cloudflare.config.ts` to it: its own queue (`fio-email-preview`, no consumer, so previews never send email) and bucket (`fio-preview-backups`), and no cron.
- Each preview version carries its own secrets: the Neon branch URL, a fresh `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` set to `https://pr-<N>-fio-preview.<subdomain>.workers.dev` (so sign-in and passkeys work there) and email and password sign-up on.
- Repository settings → Secrets and variables → Actions: secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `NEON_API_KEY`, variable `NEON_PROJECT_ID`.
- Landing page: `apps/landing` is a static, prerendered page on its own Worker, `fio-landing`, at `fio.how`. Paths that are not files redirect (307) to the same path on `app.fio.how`. The app Worker `fio` serves `app.fio.how` with `BETTER_AUTH_URL=https://app.fio.how`; passkeys use `fio.how` as their RP ID. Locally: `pnpm --filter landing dev` (port 3001); `VITE_APP_ORIGIN` points its links at another app.
- The old hosts `fio.luca-felix.com` and `app.fio.luca-felix.com` still reach Cloudflare through Cloudflare for SaaS on the `ciborro.casa` zone, where a redirect rule sends them (301) to the same path on `fio.how` and `app.fio.how`, so printed QR codes and share links keep working.

## Database

`packages/db` holds the Drizzle schema, migrations and the site store (ADRs 0001 and 0002).

- Tables: Better Auth's `users`, `sessions`, `accounts` and `verifications`; `sites` (the site document as `jsonb` plus `version`), `site_members`, `site_ops` (the append-only op log), `share_links` and `site_invites`; `photo_readings` and `label_translations` (how many panel photos and translations each person used, per month).
- Neon URLs (`*.neon.tech`) use Neon's HTTP driver; any other URL uses postgres.js over TCP, which is how the Worker reaches the local server.
- Writes check the version without locks: one SQL statement updates the site only if its version is unchanged and appends the op row, so it works over Neon's HTTP driver. A lost race re-reads and retries.
- Tests run against in-process PGlite with the real migrations.
- After changing the schema: `pnpm db:generate`. To apply migrations to a real database: `DATABASE_URL=… pnpm --filter @workspace/db migrate`.

## Auth

`packages/auth` configures Better Auth (ADR 0005) on the same database. The Worker serves it under `/api/auth/*`.

- Always on: magic link (the email goes to `EMAIL_QUEUE`) and passkeys.
- Configurable: Google and Apple turn on when their settings are filled in; email and password turns on with `AUTH_EMAIL_PASSWORD=true`. `/api/sign-in-methods` tells the web and iPhone apps which buttons to show.
- Redirect addresses: `https://app.fio.how/api/auth/callback/google` and `https://app.fio.how/api/auth/callback/apple`. The iPhone app sends the provider's ID token to `/api/auth/sign-in/social` instead.
- Google or Apple with the email of an existing account opens that account, but only when that email was confirmed before (a sign-in link or code does that). A password account that never confirmed its email is refused, so nobody can prepare an account for someone else's address.
- The web app uses the session cookie. Native apps send `Authorization: Bearer <token>`, where the token comes from the `set-auth-token` response header on sign-in (bearer plugin).

## API

`packages/api` is the REST API under `/api/v1` (ADR 0004), built with Hono and `@hono/zod-openapi`. Request bodies are validated with the zod schemas from `@workspace/core` (`siteSchema`, `opsSchema`). The OpenAPI 3.1 document is served at `/api/v1/openapi.json`, ready for generating native clients.

| Method and path                                         | Who            | What                                                                                     |
| ------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------- |
| `GET /sites`, `POST /sites`                             | Signed in      | List your sites; create or import one (you become its owner)                             |
| `GET /sites/{id}`                                       | Member         | Read a site; `ETag` and `If-None-Match` return 304 when unchanged                        |
| `PUT /sites/{id}`, `DELETE /sites/{id}`                 | Member, owner  | Replace (import) or delete                                                               |
| `POST /sites/{id}/ops`                                  | Member         | Apply ops with the version check; 409 with `{ conflict }` when an op no longer applies   |
| `GET /sites/{id}/history`                               | Member         | The op log, newest first                                                                 |
| `GET/POST /sites/{id}/share-links`, `DELETE …/{linkId}` | Member         | List, create (token returned once) and revoke share links                                |
| `GET /shared/{token}`                                   | Anyone         | Read through a share link; `public` links hide device names; cached at the edge for 60 s |
| `GET /sites/{id}/members`, `DELETE …/{userId}`          | Member, owner  | List members; remove one (or yourself)                                                   |
| `POST /sites/{id}/invites`, `POST /invites/accept`      | Owner, invitee | Email an invite link; accept it as the signed-in user                                    |
| `POST /panel-readings`                                  | Signed in      | Read a panel photo with Claude (ADR 0013); proposes rows and switches, stores no photo   |

## Web client and offline sync

`packages/client` connects the web app to the API (ADR 0007):

- `createApiClient` is a typed client for `/api/v1`. A failed `fetch` or a 5xx response becomes `OfflineError`.
- `createSyncedRepository` implements core's `SiteRepository` over the API. It keeps the last snapshot of each site and an outbox of pending writes in `localStorage`. Reads fall back to the snapshot when offline, with queued ops applied on top. Writes are queued first and sent in order. An op that no longer applies is reported as a conflict and dropped.
- `push(siteId, ops)` sends `Op[]` with the site's version and a new `clientMutationId`. The editor will call it once it turns its changes into ops.
- `onConflict(listener)` reports every op the server rejects, including ones sent later from the outbox. Each report is `{ siteId, clientMutationId, error, server }`, where `server` is the current site on the server.

In `apps/web`, signed-out users keep the local `localStorage` repository. After signing in at `/sign-in`, `getRepository()` returns the synced repository, and the outbox is flushed on start and whenever the browser comes back online.

## Labels, backups, email and errors

- **Printable labels** (ADR 0008): `packages/print` renders a PDF with `@react-pdf/renderer`:
  - landscape pages with a strip per row, each cell as wide as its switch: 17.5 mm per slot, or the panel's own `slotWidthMm` once someone measures a row. Labels shrink to fit their cell, and a 100 mm line shows whether the printer scaled the page;
  - a table per panel for the panel door, with a QR code for a share link.

  The PDF asks viewers to print at actual size (`PrintScaling`).

  It uses Geist (OFL). `downloadLabels(site, shareUrl)` in `apps/web/src/lib/labels.ts` renders it in the browser.

  The ADR 0008 test showed that react-pdf does not run inside Workers. Its yoga-layout compiles WebAssembly from bytes at runtime, which Workers forbid, and pdfkit's browser build has no standard font metrics there. So the PDF is generated in the browser, which also works offline.

- **Nightly backups** (ADR 0009): the `17 3 * * *` cron writes every site in `fio.site` format to `BACKUPS` as `backups/YYYY-MM-DD/sites/<id>.json`, plus a `manifest.json`. Restoring one is an import (`PUT /api/v1/sites/{id}`).
- **Email**: auth and invite emails go through `EMAIL_QUEUE`. The consumer sends each one through Resend and retries failures.
- **Errors**: the Worker is wrapped with `withSentry` from `@sentry/cloudflare`. It's on only when `SENTRY_DSN` is set, with 10 % of traces sampled.
