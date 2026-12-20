# 0009: Jobs, observability and backups to R2

Status: Accepted, 2026-12-20

## Context

fio needs little background work: emails, cleaning up expired links, and backups. One developer has to notice errors without running monitoring infrastructure. Neon offers point-in-time restore, but a copy outside the database provider protects against account or provider problems and doubles as an export.

## Decision

- **Background jobs**: Cloudflare **Cron Triggers** for scheduled work and **Queues** for email sending. No separate job runner.
- **Observability**: Workers logs, and **Sentry** (free tier) for errors from the web app, the iOS app and the Workers. Product analytics with PostHog's EU instance is optional.
- **Backups**:
  - Neon's point-in-time restore for recent mistakes.
  - A nightly Cron Trigger writes every site to **Cloudflare R2** (EU jurisdiction) in core's `fio.site` JSON format, together with its recent ops.
  - Users can always export their own site as `fio.site` JSON.

## Consequences

- R2 is in the stack for backups only; at this size it stays within the free tier.
- Restoring from R2 is an import through `save(site)`, which the API already supports.
- Sentry's free tier limits event volume; that is enough until there are real users.
