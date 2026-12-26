# 0014: Web addresses say home, stored ids keep `site_`

Status: Accepted, 2026-12-26

## Context

People read "home" everywhere in fio, but the address bar said `/s/site_0ijvg4k42h`. The `site_` ids are in the database, on phones and in browsers, and `/s/` links are printed on panels, so neither can change.

## Decision

- Every page of a home lives under `/home/<name>`, where the name is the id without `site_`: `/home/0ijvg4k42h/panel`, `/home/0ijvg4k42h/edit`. Share links are `/home/<token>`, which replaces the `/s/<token>` form in 0006.
- `toHomePath` and `fromHomePath` in core translate between an address and the route. The web router runs them on every address, so routes and code keep `/s/$siteId`, and stored ids and the API don't change.
- `/s/`, `/edit/` and `/setup/` links keep working for good and turn into the new address when they open.

## Consequences

- Printed codes now hold `/home/<token>`, so `/home/` has to keep working for good too.
- An id that doesn't start with `site_` keeps its `/s/` address.
- iPhone apps built before this don't recognise `/home/` codes in their own scanner. The iPhone camera opens them on the web.
