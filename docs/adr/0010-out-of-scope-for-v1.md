# 0010: AI, photos, payments, realtime and CRM are out of v1

Status: Accepted, 2026-12-20

## Context

The earlier plan included an AI chat, panel photos, and a paid tier. Each adds infrastructure, cost or legal work that the first version does not need.

## Decision

- **AI** (asking about the site, describe-to-edit) is a separate feature: [#10](https://github.com/flixlix/fio/issues/10). It is built on this backend: server-side Claude API calls, AI edits as ops with `source: 'ai'` in the op log, signed-in members only, usage tracked against a monthly allowance, starting on Claude Haiku 5.5 after a small eval.
- **Photos** are not stored. Setting up a site from a photo is recorded as an idea: [#9](https://github.com/flixlix/fio/issues/9). Stored photos would go to R2.
- **Payments**: none yet. When a paid tier comes (likely for AI), use a merchant-of-record provider such as Paddle or Lemon Squeezy, which handles EU VAT.
- **Realtime collaboration**: none (see 0007).
- **CRM**: none.

## Consequences

- v1 has no Claude API key, no file uploads and no payment provider to secure.
- The op log, `source` field and per-user data model already leave room for all of them.
