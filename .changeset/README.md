# Changesets

A pull request that changes what people see in fio adds a changeset:

```sh
pnpm changeset
```

Pick `web`, choose the bump, and write one sentence for the changelog. Internal changes (tooling, CI, tests, refactors) need none, or `pnpm changeset --empty` if you want to say so.

## Writing one

Write for the person labelling their panel, not for a developer. Say what they notice, and why if it matters to them.

| Instead of                          | Write                                                   |
| ----------------------------------- | ------------------------------------------------------- |
| Fix `applyOps` ordering.            | Undo no longer brings back a breaker you deleted.       |
| Refactor the label print component. | Labels print in colour.                                 |
| Fixes a bug with share links.       | Share links open on the panel you shared, not the site. |
| Various improvements.               | Breaker names no longer wrap on small phones.           |

`pnpm check` enforces this:

- Only `web` with patch, minor or major.
- One sentence, 3 words to 100 characters, a capital letter at the start and a full stop at the end.
- No code: no backticks, code names, file paths or developer words (component, refactor, API, schema, test, ...).
- No vague words (bug, issue, various, improvements, ...).
- A major change may add lines after the sentence, saying what people must do differently.

## Overrides

Each changelog line links to the pull request that added the changeset. To link a different one, or credit someone else, add an `_` block:

```markdown
---
"web": patch
_:
  pr: 56
  commit: 72cc099
  author: flixlix
---

Share links open on the panel you shared, not the site.
```

`pnpm check` rejects anything but a pull request number, a commit hash and GitHub logins.

## Release notes

`apps/web/CHANGELOG.md` reads like this:

```markdown
## 0.2.0 · 2026-12-21

### New

- Labels print in colour. ([#57](https://github.com/flixlix/fio/pull/57))

### Fixes and polish

- Share links open on the panel you shared, not the site. ([#56](https://github.com/flixlix/fio/pull/56))
```

Breaking changes come first, then New, then Fixes and polish.

On `main`, the Release workflow keeps a `chore: version packages` pull request open. Merging it bumps `apps/web/package.json` and writes `apps/web/CHANGELOG.md`. Nothing is published to npm.
