# 0004: REST with OpenAPI generated from the core zod schemas

Status: Accepted, 2026-12-20

## Context

Clients: the web app (TanStack Start), the native iOS app (SwiftUI), and possibly Android later. All need a typed client. tRPC has no Swift client, and GraphQL is too heavy for one developer.

## Decision

- A small **REST API** under `/api/v1`, described by an **OpenAPI** document generated from the zod schemas in `packages/core` (zod 4 exports JSON Schema).
- Native clients use generated clients (for example `swift-openapi-generator` on iOS).
- The web app calls the same handlers through **TanStack Start server functions**, so there is one implementation with two entry points.
- Core endpoints: list sites, get a site, create or import a site, apply ops (0002), manage members and share links, read a site through a share token.
- Responses carry the site `version`; `ETag` and `If-None-Match` let clients and the edge skip unchanged sites.

## Consequences

- The domain types are defined once, in core, and flow to every client.
- The HTTP repository that implements `SiteRepository` lives outside core (in `apps/web` or a separate package), so core keeps zod as its only dependency.
- API changes go through versioned paths.
