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

On `main`, the Release workflow keeps a `chore: version packages` pull request open. Merging it bumps `apps/web/package.json` and writes `apps/web/CHANGELOG.md`. Nothing is published to npm.
