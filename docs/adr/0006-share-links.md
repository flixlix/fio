# 0006: Named, revocable share links with two visibility levels

Status: Accepted, 2026-12-20

## Context

The printed QR code opens the live site for anyone, without an account. The site reveals details of the home, such as where cameras and access points are. Access must be revocable, and different audiences (the panel label, an electrician for a week) may need different links.

## Decision

- A site can have several **named share links**, for example "Label on panel" or "Electrician, March". Each is `/s/<token>` with a random 128-bit token (22 base62 characters).
- Only a hash of the token is stored. Each link can be **revoked** or given an **expiry** on its own.
- Each link has a **visibility level**: `full` (default) or `public`, which hides device names. The server redacts the document before it leaves; the cache is keyed per link.
- Share links are read-only.
- Public reads are cached at Cloudflare's edge, keyed by link and site version, so scans rarely reach the database.
- Universal links and the iOS App Clip handle `/s/*`.

## Consequences

- Revoking a link breaks every QR code printed with it; the owner prints a new label strip. This was accepted explicitly.
- A copied URL stops working once its link is revoked, unlike a permanent site URL with an on/off switch.
- Redaction is a pure function, so it can be tested next to core.
