# 0005: Better Auth with passkeys, magic link, Apple and Google

Status: Accepted, 2026-12-20

## Context

Owners and editors need accounts; people who scan a QR code must not. The auth data should live in our own database (0001), and it must work for the web app and native apps. Apple's App Store rules require Sign in with Apple when an iOS app offers another third-party sign-in such as Google.

## Decision

- **Better Auth**, with its tables in Neon through the Drizzle adapter.
- Sign-in methods: **passkeys**, **email magic link**, **Sign in with Apple** and **Google**.
- The web app uses session cookies. Native apps send bearer tokens; on iOS, Sign in with Apple sends Apple's ID token to the server without a browser redirect.
- Sites are owned through `site_members (site_id, user_id, role)` with roles `owner` and `editor`. Editors are invited by an emailed link. Data is designed for many sites per account.
- No organisations, teams or billing entities yet.

## Consequences

- No per-user cost from an auth provider.
- We run auth ourselves: email delivery for magic links and invites needs a provider (chosen when implemented), and security updates to Better Auth are on us.
- Organisations can be added later as another table without changing how sites are stored.
